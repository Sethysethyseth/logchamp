const prisma = require("../lib/prisma");
const { isConsentActive } = require("../ai/consent");
const { getCoachConfig, getCoachKeySecret, DEFAULT_MODEL } = require("../coach/config");
const { resolveCoachKey, KEY_FORMAT_RE } = require("../coach/keyResolver");
const { encryptCoachKey, decryptCoachKey } = require("../coach/keyVault");
const {
  WEEKLY_LIMIT,
  WINDOW_MS,
  IMPORT_MAP_COST,
  IMPORT_FIX_MAX_COST,
  PALETTE_COST,
  weeklyCapApplies,
  evaluateWeeklyCap,
  capFromEvaluation,
} = require("../coach/weeklyCap");
const {
  chooseImportFixPath,
  importFixCostForTokens,
  resolveImportFixTokens,
  parseImportFixRequest,
  formatProblemsForPrompt,
  BLOCK_DRAFT_MAX_TEXT_CHARS,
  BLOCK_DRAFT_MAX_TOKENS,
  BLOCK_FORMAT_JSON_SCHEMA,
  blockErrorForStopReason,
  buildBlockDraftSystemPrompt,
  buildBlockDraftMessages,
  buildCursorBlockDraftSystem,
  parseBlockCandidate,
  validateDraftCandidate,
} = require("../coach/importFix");
const { reserveUses, settleUses, refundUses } = require("../coach/usageLedger");
const { CoachProviderError, completeAnthropic } = require("../coach/provider");
const { completeCursor, extractFirstJsonText } = require("../coach/cursorProvider");
const {
  PALETTE_JSON_SCHEMA,
  PALETTE_SYSTEM_PROMPT,
  parseDescription,
  validatePalette,
  mockPaletteFor,
} = require("../coach/palette");
const { mockBlockDraftFor, mockImportRecipeFor } = require("../coach/mockProvider");
const {
  IMPORT_MAP_MAX_TOKENS,
  importMapErrorForStopReason,
  parseImportMapRequest,
  buildImportMapSystemPrompt,
  buildImportMapMessages,
  buildCursorImportMapSystem,
  parseImportMapCandidate,
  validateImportMapCandidate,
  sampleForRecipe,
} = require("../coach/importMap");

// Same shared thinking+response budget as MAX_TOKENS. A complete JSON
// palette is a few hundred tokens; 3000 leaves room for thinking so
// stop_reason: max_tokens does not become a 502. Do not lower this.
const PALETTE_MAX_TOKENS = 3000;

/**
 * Palette completions that did not finish cleanly. Shape matches the
 * existing palette_refused branch: 422 + { error }. max_tokens is its
 * own code so a truncated record is never mistaken for palette_invalid.
 */
function paletteErrorForStopReason(stopReason) {
  if (stopReason === "refusal") {
    return { status: 422, body: { error: "palette_refused" } };
  }
  if (stopReason === "max_tokens") {
    return {
      status: 422,
      body: {
        error: "palette_truncated",
        message: "The model ran out of room.",
      },
    };
  }
  return null;
}

async function loadCoachAccess(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { aiConnectorEnabled: true, aiConsent: true, email: true },
  });
  if (!user) return null;
  return {
    consentGranted: isConsentActive(user.aiConsent),
    entitled: Boolean(user.aiConnectorEnabled),
    email: user.email,
  };
}

/**
 * Resolve the provider + key for this request without doing any data work.
 * `byoKey` is the decrypted vault plaintext from loadStoredByoKey, or null.
 * Mock still short-circuits. Otherwise a stored BYO key wins and forces
 * Anthropic; the hosted key applies when there is no stored key.
 * Returns { ok: true, keyInfo, config } or { ok: false, status, error, reason }.
 */
function resolveCoachProvider({ byoKey, entitled, config = getCoachConfig() }) {
  if (config.provider === "mock") {
    return {
      ok: true,
      config,
      keyInfo: { source: "mock", key: null, reason: null },
      provider: "mock",
    };
  }
  const keyInfo = resolveCoachKey({
    byoKey,
    hostedKey: config.hostedKey,
    entitled,
    hostedProvider: config.provider,
  });
  if (!keyInfo.source) {
    return {
      ok: false,
      status: 409,
      error: "coach_unavailable",
      reason: keyInfo.reason,
      config,
      provider: null,
    };
  }
  // BYO is always the Anthropic path, even when the hosted provider is cursor.
  // COACH_MODEL names the HOSTED provider's model, so BYO honors it only when
  // that provider is anthropic too - otherwise a cursor `COACH_MODEL=auto`
  // would be sent to Anthropic and every BYO request would fail.
  if (keyInfo.source === "byo") {
    const model =
      config.provider === "anthropic" && config.modelExplicit ? config.model : DEFAULT_MODEL;
    const resolvedConfig = { ...config, provider: "anthropic", model };
    return {
      ok: true,
      config: resolvedConfig,
      keyInfo,
      provider: "anthropic",
    };
  }
  return { ok: true, config, keyInfo, provider: config.provider };
}

/**
 * Decrypted BYO key for this user, or null when there is no row, no vault
 * secret, or the blob does not open. A failure logs one line and nothing else.
 */
async function loadStoredByoKey(userId, db = prisma) {
  const secret = getCoachKeySecret();
  if (!secret || userId == null || userId === "") return null;
  if (!db || !db.userCoachKey || typeof db.userCoachKey.findUnique !== "function") {
    return null;
  }
  const row = await db.userCoachKey.findUnique({
    where: { userId },
    select: { ciphertext: true },
  });
  if (!row || typeof row.ciphertext !== "string" || !row.ciphertext) return null;
  try {
    return decryptCoachKey(row.ciphertext, secret, userId);
  } catch {
    console.error(`byo key decrypt failed ${userId}`);
    return null;
  }
}

/** PUT /coach/key { key } - encrypt and upsert. Never echoes the key. */
async function putCoachKey(req, res, next) {
  try {
    const raw = req.body && typeof req.body.key === "string" ? req.body.key.trim() : "";
    if (!KEY_FORMAT_RE.test(raw)) {
      return res.status(400).json({
        error: "That doesn't look like an Anthropic API key.",
      });
    }
    if (!getCoachConfig().byoStorageAvailable) {
      return res.status(503).json({ error: "byo_unavailable" });
    }
    const secret = getCoachKeySecret();
    const ciphertext = encryptCoachKey(raw, secret, req.authUserId);
    const last4 = raw.slice(-4);
    await prisma.userCoachKey.upsert({
      where: { userId: req.authUserId },
      create: { userId: req.authUserId, ciphertext, last4 },
      update: { ciphertext, last4 },
    });
    return res.json({ saved: true, last4 });
  } catch (err) {
    return next(err);
  }
}

/** DELETE /coach/key - 204 whether or not a row existed. */
async function deleteCoachKey(req, res, next) {
  try {
    await prisma.userCoachKey.deleteMany({ where: { userId: req.authUserId } });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
}

function capAppliesToAccess(source, email) {
  return weeklyCapApplies(source, email, process.env.COACH_UNCAPPED_EMAILS);
}

/**
 * Abort an in-flight provider call when the client disconnects (bkr-d2): a
 * draft or recipe the phone never receives must not finish and stay charged.
 */
function abortOnClientClose(res) {
  const controller = new AbortController();
  if (res && typeof res.on === "function") {
    res.on("close", () => {
      if (!res.writableEnded) controller.abort();
    });
  }
  return controller;
}

function weeklyLimitBody(cap, needed) {
  return {
    error: "weekly_limit",
    limit: cap.limit,
    used: cap.used,
    remaining: cap.remaining,
    needed,
    nextAvailableAt: cap.nextAvailableAt,
  };
}

async function loadWeeklyCap(userId, now = new Date()) {
  const windowStart = new Date(now.getTime() - WINDOW_MS);
  const rows = await prisma.coachUsage.findMany({
    where: { userId, createdAt: { gt: windowStart } },
    select: { createdAt: true },
  });
  const evaluated = evaluateWeeklyCap(
    rows.map((row) => row.createdAt),
    now
  );
  return capFromEvaluation(evaluated);
}

async function removeUsageRow(usageId) {
  if (usageId == null) return;
  try {
    await prisma.coachUsage.delete({ where: { id: usageId } });
  } catch (err) {
    if (err && err.code === "P2025") return;
    console.error("[coach] failed to uncount unused question", err && err.message);
  }
}

/**
 * GET /coach/status - what the client needs to render the right state.
 * Never echoes a key. `source` is "mock" | "hosted" | "byo" | null.
 */
async function getCoachStatus(req, res, next) {
  try {
    const access = await loadCoachAccess(req.authUserId);
    if (!access) return res.status(404).json({ error: "User not found" });

    const config = getCoachConfig();
    const resolved = resolveCoachProvider({
      byoKey: await loadStoredByoKey(req.authUserId),
      entitled: access.entitled,
      config,
    });

    const provider = resolved.ok ? resolved.provider : config.provider;
    const model = resolved.ok ? resolved.config.model : config.model;
    const source = resolved.ok ? resolved.keyInfo.source : null;
    const keyRow = await prisma.userCoachKey.findUnique({
      where: { userId: req.authUserId },
      select: { last4: true },
    });
    let weeklyCap = null;
    if (source && capAppliesToAccess(source, access.email)) {
      const cap = await loadWeeklyCap(req.authUserId);
      weeklyCap = {
        limit: cap.limit,
        used: cap.used,
        remaining: cap.remaining,
        nextAvailableAt: cap.nextAvailableAt,
      };
    }
    return res.json({
      consentGranted: access.consentGranted,
      entitled: access.entitled,
      available: access.consentGranted && resolved.ok,
      help: { available: resolved.ok },
      source,
      reason: access.consentGranted ? (resolved.ok ? null : resolved.reason) : "no_consent",
      provider,
      model: provider === "mock" ? "mock" : model,
      weeklyCap,
      byoKey: {
        saved: Boolean(keyRow),
        last4: keyRow ? keyRow.last4 : null,
        storageAvailable: config.byoStorageAvailable,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /coach/palette { description } - ai-theming.md. The model returns a
 * fixed-shape token record (structured output, never CSS); the server-side
 * validator is authoritative and rejects rather than repairs. Nothing is
 * persisted here: the client keeps the palette per device.
 */
async function generatePalette(req, res, next, deps = {}) {
  let reservedIds = null;
  let delivered = false;
  const prismaClient = deps.prisma || prisma;
  const reserve = deps.reserveUses || reserveUses;
  const settle = deps.settleUses || settleUses;
  const refund = deps.refundUses || refundUses;
  const loadAccess = deps.loadCoachAccess || loadCoachAccess;
  const resolveProvider = deps.resolveCoachProvider || resolveCoachProvider;
  const completeAnthropicFn = deps.completeAnthropic || completeAnthropic;
  const completeCursorFn = deps.completeCursor || completeCursor;

  try {
    const description = parseDescription(req.body && req.body.description);
    if (!description) {
      return res.status(400).json({ error: "description is required" });
    }

    const access = await loadAccess(req.authUserId);
    if (!access) return res.status(404).json({ error: "User not found" });
    if (!access.consentGranted) {
      return res.status(403).json({ error: "forbidden", reason: "no_consent" });
    }

    const resolved = resolveProvider({
      byoKey: await loadStoredByoKey(req.authUserId, prismaClient),
      entitled: access.entitled,
    });
    if (!resolved.ok) {
      return res.status(resolved.status).json({ error: resolved.error, reason: resolved.reason });
    }

    const capApplies = capAppliesToAccess(resolved.keyInfo.source, access.email);
    if (capApplies) {
      const reserved = await reserve(prismaClient, req.authUserId, PALETTE_COST, new Date());
      if (!reserved.ok) {
        return res.status(429).json(weeklyLimitBody(reserved.cap, PALETTE_COST));
      }
      reservedIds = reserved.ids;
    }

    let candidate;
    if (resolved.keyInfo.source === "mock") {
      candidate = mockPaletteFor(description);
    } else if (resolved.provider === "cursor") {
      const raw = await completeCursorFn({
        apiKey: resolved.keyInfo.key,
        model: resolved.config.model,
        system: [
          {
            type: "text",
            text: [
              PALETTE_SYSTEM_PROMPT,
              "",
              "Return ONLY one JSON object matching this schema. No prose before or after. A ```json fence is allowed.",
              JSON.stringify(PALETTE_JSON_SCHEMA),
            ].join("\n"),
          },
        ],
        messages: [{ role: "user", content: `Design a palette for: ${description}` }],
      });
      const jsonText = extractFirstJsonText(raw);
      try {
        if (!jsonText) throw new Error("no json");
        candidate = JSON.parse(jsonText);
      } catch {
        return res.status(502).json({ error: "palette_invalid", errors: ["The model did not return a palette."] });
      }
    } else {
      const message = await completeAnthropicFn({
        apiKey: resolved.keyInfo.key,
        model: resolved.config.model,
        system: [{ type: "text", text: PALETTE_SYSTEM_PROMPT }],
        messages: [{ role: "user", content: `Design a palette for: ${description}` }],
        effort: resolved.config.effort,
        maxTokens: PALETTE_MAX_TOKENS,
        outputFormat: { type: "json_schema", schema: PALETTE_JSON_SCHEMA },
      });
      const stopErr = paletteErrorForStopReason(message && message.stop_reason);
      if (stopErr) {
        return res.status(stopErr.status).json(stopErr.body);
      }
      const text = (Array.isArray(message && message.content) ? message.content : [])
        .filter((block) => block && block.type === "text" && typeof block.text === "string")
        .map((block) => block.text)
        .join("");
      try {
        candidate = JSON.parse(text);
      } catch {
        return res.status(502).json({ error: "palette_invalid", errors: ["The model did not return a palette."] });
      }
    }

    const validated = validatePalette(candidate);
    if (!validated.ok) {
      return res.status(422).json({ error: "palette_invalid", errors: validated.errors.slice(0, 6) });
    }
    delivered = true;
    return res.json({ palette: validated.palette, source: resolved.keyInfo.source });
  } catch (err) {
    if (err instanceof CoachProviderError) {
      return res.status(502).json({ error: err.code, message: err.message });
    }
    return next(err);
  } finally {
    if (reservedIds) {
      if (delivered) await settle(prismaClient, reservedIds, PALETTE_COST);
      else await refund(prismaClient, reservedIds);
    }
  }
}

/**
 * POST /coach/import-map { text, unit? } - bks1 AI layout recipe.
 * Same access / consent / provider resolution as generatePalette. Reserves
 * IMPORT_MAP_COST (3) CoachUsage rows before the model call; refunds on
 * any failure.
 */
async function importMap(req, res, next, deps = {}) {
  let reservedIds = null;
  let delivered = false;
  const clientGone = abortOnClientClose(res);
  const completeAnthropicFn = deps.completeAnthropic || completeAnthropic;
  const completeCursorFn = deps.completeCursor || completeCursor;
  const loadAccess = deps.loadCoachAccess || loadCoachAccess;
  const resolveProvider = deps.resolveCoachProvider || resolveCoachProvider;
  const prismaClient = deps.prisma || prisma;
  const reserve = deps.reserveUses || reserveUses;
  const settle = deps.settleUses || settleUses;
  const refund = deps.refundUses || refundUses;

  try {
    const parsed = parseImportMapRequest(req.body);
    if (!parsed.ok) return res.status(parsed.status).json({ error: parsed.error });
    const { text, unit } = parsed.value;

    const access = await loadAccess(req.authUserId);
    if (!access) return res.status(404).json({ error: "User not found" });
    if (!access.consentGranted) {
      return res.status(403).json({ error: "forbidden", reason: "no_consent" });
    }

    const resolved = resolveProvider({
      byoKey: await loadStoredByoKey(req.authUserId, prismaClient),
      entitled: access.entitled,
    });
    if (!resolved.ok) {
      return res.status(resolved.status).json({
        error: resolved.error,
        reason: resolved.reason,
      });
    }

    const capApplies = capAppliesToAccess(resolved.keyInfo.source, access.email);
    if (capApplies) {
      const reserved = await reserve(
        prismaClient,
        req.authUserId,
        IMPORT_MAP_COST,
        new Date()
      );
      if (!reserved.ok) {
        return res.status(429).json(weeklyLimitBody(reserved.cap, IMPORT_MAP_COST));
      }
      reservedIds = reserved.ids;
    }

    const sample = sampleForRecipe(text);

    let candidate;
    if (resolved.keyInfo.source === "mock") {
      candidate = (deps.mockImportRecipeFor || mockImportRecipeFor)(text);
    } else if (resolved.provider === "cursor") {
      const raw = await completeCursorFn({
        apiKey: resolved.keyInfo.key,
        model: resolved.config.model,
        system: buildCursorImportMapSystem({ unit }),
        messages: buildImportMapMessages({ sample }),
        signal: clientGone.signal,
        ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
      });
      const parsedCandidate = parseImportMapCandidate(raw, { provider: "cursor" });
      if (!parsedCandidate.ok) {
        return res.status(422).json({
          error: "import_map_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        });
      }
      candidate = parsedCandidate.candidate;
    } else {
      const message = await completeAnthropicFn({
        apiKey: resolved.keyInfo.key,
        model: resolved.config.model,
        system: [
          {
            type: "text",
            text: buildImportMapSystemPrompt({ unit }),
          },
        ],
        messages: buildImportMapMessages({ sample }),
        effort: resolved.config.effort,
        maxTokens: IMPORT_MAP_MAX_TOKENS,
        signal: clientGone.signal,
        ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
      });
      const stopErr = importMapErrorForStopReason(message && message.stop_reason);
      if (stopErr) {
        return res.status(stopErr.status).json(stopErr.body);
      }
      const parsedCandidate = parseImportMapCandidate(message && message.content, {
        provider: "anthropic",
      });
      if (!parsedCandidate.ok) {
        return res.status(422).json({
          error: "import_map_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        });
      }
      candidate = parsedCandidate.candidate;
    }

    const validated = validateImportMapCandidate(candidate, text);
    if (!validated.ok) {
      return res.status(validated.status).json(validated.body);
    }

    delivered = true;
    return res.json({ recipe: validated.recipe });
  } catch (err) {
    if (clientGone.signal.aborted) return res.end();
    if (err instanceof CoachProviderError) {
      return res.status(502).json({ error: err.code, message: err.message });
    }
    return next(err);
  } finally {
    if (reservedIds) {
      if (delivered) await settle(prismaClient, reservedIds, IMPORT_MAP_COST);
      else await refund(prismaClient, reservedIds);
    }
  }
}

/**
 * Shared import-map recipe completion (used by importMap + importFix).
 * Returns { ok, recipe, usage, promptChars, replyChars } or { ok:false, status, body }.
 */
async function completeImportMapRecipe({
  text,
  unit,
  problems,
  resolved,
  signal,
  deps = {},
}) {
  const completeAnthropicFn = deps.completeAnthropic || completeAnthropic;
  const completeCursorFn = deps.completeCursor || completeCursor;
  const sample = sampleForRecipe(text);
  const problemSuffix = formatProblemsForPrompt(problems);
  const baseMessages = buildImportMapMessages({ sample });
  const messages = problemSuffix
    ? [
        {
          role: "user",
          content: `${baseMessages[0].content}${problemSuffix}`,
        },
      ]
    : baseMessages;
  const systemText = buildImportMapSystemPrompt({ unit });
  const promptChars =
    systemText.length + messages.reduce((n, m) => n + String(m.content || "").length, 0);

  let candidate;
  let usage = null;
  let replyChars = 0;

  if (resolved.keyInfo.source === "mock") {
    candidate = (deps.mockImportRecipeFor || mockImportRecipeFor)(text);
    replyChars = JSON.stringify(candidate).length;
  } else if (resolved.provider === "cursor") {
    const raw = await completeCursorFn({
      apiKey: resolved.keyInfo.key,
      model: resolved.config.model,
      system: buildCursorImportMapSystem({ unit }),
      messages,
      signal,
      ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
    });
    replyChars = typeof raw === "string" ? raw.length : 0;
    const parsedCandidate = parseImportMapCandidate(raw, { provider: "cursor" });
    if (!parsedCandidate.ok) {
      return {
        ok: false,
        status: 422,
        body: {
          error: "import_map_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        },
      };
    }
    candidate = parsedCandidate.candidate;
  } else {
    const message = await completeAnthropicFn({
      apiKey: resolved.keyInfo.key,
      model: resolved.config.model,
      system: [{ type: "text", text: systemText }],
      messages,
      effort: resolved.config.effort,
      maxTokens: IMPORT_MAP_MAX_TOKENS,
      signal,
      ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
    });
    const stopErr = importMapErrorForStopReason(message && message.stop_reason);
    if (stopErr) {
      return { ok: false, status: stopErr.status, body: stopErr.body };
    }
    usage = message && message.usage ? message.usage : null;
    const parsedCandidate = parseImportMapCandidate(message && message.content, {
      provider: "anthropic",
    });
    if (!parsedCandidate.ok) {
      return {
        ok: false,
        status: 422,
        body: {
          error: "import_map_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        },
      };
    }
    candidate = parsedCandidate.candidate;
    replyChars = JSON.stringify(candidate).length;
  }

  const validated = validateImportMapCandidate(candidate, text);
  if (!validated.ok) {
    return { ok: false, status: validated.status, body: validated.body };
  }
  return {
    ok: true,
    recipe: validated.recipe,
    usage,
    promptChars,
    replyChars,
  };
}

/**
 * Shared convert-mode block draft completion (used by importFix).
 * Returns { ok, block, stats, usage, promptChars, replyChars } or failure.
 */
async function completeBlockConvert({
  text,
  unit,
  problems,
  resolved,
  signal,
  deps = {},
}) {
  const completeAnthropicFn = deps.completeAnthropic || completeAnthropic;
  const completeCursorFn = deps.completeCursor || completeCursor;
  const mode = "convert";
  const problemSuffix = formatProblemsForPrompt(problems);
  const baseMessages = buildBlockDraftMessages({ mode, text });
  const messages = problemSuffix
    ? [
        {
          role: "user",
          content: `${baseMessages[0].content}${problemSuffix}`,
        },
      ]
    : baseMessages;
  const systemText = buildBlockDraftSystemPrompt({ mode, unit, trainingSummary: null });
  const promptChars =
    systemText.length + messages.reduce((n, m) => n + String(m.content || "").length, 0);

  let candidate;
  let usage = null;
  let replyChars = 0;

  if (resolved.keyInfo.source === "mock") {
    candidate = mockBlockDraftFor(mode, unit);
    replyChars = JSON.stringify(candidate).length;
  } else if (resolved.provider === "cursor") {
    const raw = await completeCursorFn({
      apiKey: resolved.keyInfo.key,
      model: resolved.config.model,
      system: buildCursorBlockDraftSystem({ mode, unit, trainingSummary: null }),
      messages,
      signal,
      ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
    });
    replyChars = typeof raw === "string" ? raw.length : 0;
    const parsedCandidate = parseBlockCandidate(raw, { provider: "cursor" });
    if (!parsedCandidate.ok) {
      return {
        ok: false,
        status: 502,
        body: {
          error: "block_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        },
      };
    }
    candidate = parsedCandidate.candidate;
  } else {
    const message = await completeAnthropicFn({
      apiKey: resolved.keyInfo.key,
      model: resolved.config.model,
      system: [{ type: "text", text: systemText }],
      messages,
      effort: resolved.config.effort,
      maxTokens: BLOCK_DRAFT_MAX_TOKENS,
      outputFormat: { type: "json_schema", schema: BLOCK_FORMAT_JSON_SCHEMA },
      signal,
      ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}),
    });
    const stopErr = blockErrorForStopReason(message && message.stop_reason);
    if (stopErr) {
      return { ok: false, status: stopErr.status, body: stopErr.body };
    }
    usage = message && message.usage ? message.usage : null;
    const parsedCandidate = parseBlockCandidate(message && message.content, {
      provider: "anthropic",
    });
    if (!parsedCandidate.ok) {
      return {
        ok: false,
        status: 502,
        body: {
          error: "block_invalid",
          errors: [{ path: "", message: parsedCandidate.error }],
        },
      };
    }
    candidate = parsedCandidate.candidate;
    replyChars = JSON.stringify(candidate).length;
  }

  const validated = validateDraftCandidate(candidate, unit);
  if (!validated.ok) {
    return { ok: false, status: validated.status, body: validated.body };
  }
  return {
    ok: true,
    block: validated.block,
    stats: validated.stats,
    usage,
    promptChars,
    replyChars,
  };
}

/**
 * POST /coach/import-fix { text, unit?, problems? } - bkr3.
 * Table text -> import-map recipe path; prose -> convert. Reserves
 * IMPORT_FIX_MAX_COST (4), settles 1-4 by tokens, refunds on any failure.
 */
async function importFix(req, res, next, deps = {}) {
  let reservedIds = null;
  let settleCost = null;
  let delivered = false;
  const clientGone = abortOnClientClose(res);
  const loadAccess = deps.loadCoachAccess || loadCoachAccess;
  const resolveProvider = deps.resolveCoachProvider || resolveCoachProvider;
  const prismaClient = deps.prisma || prisma;
  const reserve = deps.reserveUses || reserveUses;
  const settle = deps.settleUses || settleUses;
  const refund = deps.refundUses || refundUses;
  const choosePath = deps.chooseImportFixPath || chooseImportFixPath;
  const runRecipe = deps.completeImportMapRecipe || completeImportMapRecipe;
  const runConvert = deps.completeBlockConvert || completeBlockConvert;

  try {
    const parsed = parseImportFixRequest(req.body);
    if (!parsed.ok) return res.status(parsed.status).json({ error: parsed.error });
    const { text, unit, problems } = parsed.value;
    const path = choosePath(text);
    // Only the recipe path samples the text; the convert path sends all of it,
    // so it keeps its own tighter input cap (seat fix at landing).
    if (path === "convert" && text.length > BLOCK_DRAFT_MAX_TEXT_CHARS) {
      return res.status(400).json({
        error: `That's too long for the AI to rewrite. Paste up to ${BLOCK_DRAFT_MAX_TEXT_CHARS.toLocaleString("en-US")} characters, or a table.`,
      });
    }
    const convertUnit = unit === "kg" || unit === "lb" ? unit : "lb";

    const access = await loadAccess(req.authUserId);
    if (!access) return res.status(404).json({ error: "User not found" });
    if (!access.consentGranted) {
      return res.status(403).json({ error: "forbidden", reason: "no_consent" });
    }

    const resolved = resolveProvider({
      byoKey: await loadStoredByoKey(req.authUserId, prismaClient),
      entitled: access.entitled,
    });
    if (!resolved.ok) {
      return res.status(resolved.status).json({
        error: resolved.error,
        reason: resolved.reason,
      });
    }

    let remainingAfter = null;
    const capApplies = capAppliesToAccess(resolved.keyInfo.source, access.email);
    if (capApplies) {
      const reserved = await reserve(
        prismaClient,
        req.authUserId,
        IMPORT_FIX_MAX_COST,
        new Date()
      );
      if (!reserved.ok) {
        return res
          .status(429)
          .json(weeklyLimitBody(reserved.cap, IMPORT_FIX_MAX_COST));
      }
      reservedIds = reserved.ids;
      remainingAfter = reserved.cap.remaining;
    }

    let result;
    if (path === "recipe") {
      result = await runRecipe({
        text,
        unit,
        problems,
        resolved,
        signal: clientGone.signal,
        deps,
      });
    } else {
      result = await runConvert({
        text,
        unit: convertUnit,
        problems,
        resolved,
        signal: clientGone.signal,
        deps,
      });
    }

    if (!result.ok) {
      return res.status(result.status).json(result.body);
    }

    const { tokens } = resolveImportFixTokens({
      usage: result.usage,
      promptChars: result.promptChars,
      replyChars: result.replyChars,
    });
    const cost = importFixCostForTokens(tokens);
    settleCost = cost;
    if (remainingAfter != null) {
      remainingAfter = remainingAfter + (IMPORT_FIX_MAX_COST - cost);
    }

    delivered = true;
    if (path === "recipe") {
      return res.json({
        kind: "recipe",
        recipe: result.recipe,
        cost,
        remaining: remainingAfter,
      });
    }
    return res.json({
      kind: "block",
      block: result.block,
      stats: result.stats,
      cost,
      remaining: remainingAfter,
    });
  } catch (err) {
    if (clientGone.signal.aborted) return res.end();
    if (err instanceof CoachProviderError) {
      return res.status(502).json({ error: err.code, message: err.message });
    }
    return next(err);
  } finally {
    if (reservedIds) {
      if (delivered && settleCost != null) {
        await settle(prismaClient, reservedIds, settleCost);
      } else {
        await refund(prismaClient, reservedIds);
      }
    }
  }
}

module.exports = {
  getCoachStatus,
  generatePalette,
  importMap,
  importFix,
  putCoachKey,
  deleteCoachKey,
  loadStoredByoKey,
  resolveCoachProvider,
  paletteErrorForStopReason,
  blockErrorForStopReason,
  importMapErrorForStopReason,
  completeImportMapRecipe,
  completeBlockConvert,
  // Test / status helpers kept for compatibility.
  loadWeeklyCap,
  removeUsageRow,
  WEEKLY_LIMIT,
};
