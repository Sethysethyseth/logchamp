/**
 * Coach import-fix helpers (bkr3). Pure route choice + token cost tier for
 * POST /coach/import-fix. Reuses the standard delimited reader for "is this
 * a table?" - never invents a second detector.
 */

const { parseDelimited } = require("../blocks/parseDelimited");
const {
  BLOCK_FORMAT_AI_INSTRUCTIONS,
  BLOCK_FORMAT_JSON_SCHEMA,
} = require("../blocks/aiFormatPrompt");
const { validateBlockDraft } = require("../blocks/blockFormat");
const { extractFirstJsonText } = require("./cursorProvider");
const {
  IMPORT_FIX_MAX_COST,
  IMPORT_FIX_TIER_1_MAX_TOKENS,
  IMPORT_FIX_TIER_2_MAX_TOKENS,
  IMPORT_FIX_TIER_3_MAX_TOKENS,
} = require("./weeklyCap");
const { MAX_TEXT_CHARS: IMPORT_MAP_MAX_TEXT } = require("./importMap");

const MAX_PROBLEMS = 20;
/** Table test (seat fix at landing): see looksLikeTable. */
const MAX_HEADER_CELL_CHARS = 40;
const MIN_ALIGNED_ROW_SHARE = 0.7;
const MAX_PROBLEM_CHARS = 200;
/** Input cap for the convert path: it sends the whole text to the model. */
const BLOCK_DRAFT_MAX_TEXT_CHARS = 20000;
const BLOCK_DRAFT_MAX_TOKENS = 8000;

/** Sentinel block name in the generate-mode wording of buildBlockDraftSystemPrompt. */
const OFF_TOPIC_BLOCK_NAME = "[[OFF_TOPIC]]";

/**
 * True when the text looks like a spreadsheet table: a header row that
 * splits into multiple columns under the standard delimited reader, plus
 * at least one data row. Prose / notes / single-column dumps are false.
 */
function looksLikeTable(text) {
  if (typeof text !== "string" || !text.trim()) return false;
  try {
    const parsed = parseDelimited(text);
    const { header, rows } = parsed;
    if (!Array.isArray(header) || header.length < 2) return false;
    if (!Array.isArray(rows) || rows.length < 1) return false;
    // A header is short labels, not sentences.
    if (header.some((cell) => String(cell).trim().length > MAX_HEADER_CELL_CHARS)) {
      return false;
    }
    // Most rows line up with the header (+/- 1 cell for a ragged last column).
    // Prose that happens to contain commas splits into ragged rows.
    const aligned = rows.filter((r) => Math.abs(r.length - header.length) <= 1).length;
    return aligned / rows.length >= MIN_ALIGNED_ROW_SHARE;
  } catch {
    return false;
  }
}

/** Route choice for import-fix: table -> recipe, else convert. */
function chooseImportFixPath(text) {
  return looksLikeTable(text) ? "recipe" : "convert";
}

/**
 * Token-total -> uses charged (1..IMPORT_FIX_MAX_COST).
 * <= 4k -> 1; <= 8k -> 2; <= 14k -> 3; above -> 4.
 */
function importFixCostForTokens(totalTokens) {
  const n =
    typeof totalTokens === "number" && Number.isFinite(totalTokens)
      ? Math.max(0, totalTokens)
      : 0;
  if (n <= IMPORT_FIX_TIER_1_MAX_TOKENS) return 1;
  if (n <= IMPORT_FIX_TIER_2_MAX_TOKENS) return 2;
  if (n <= IMPORT_FIX_TIER_3_MAX_TOKENS) return 3;
  return IMPORT_FIX_MAX_COST;
}

/** Cursor / no-usage fallback: ceil(chars / 4). */
function estimateTokensFromChars(chars) {
  const n =
    typeof chars === "number" && Number.isFinite(chars) ? Math.max(0, chars) : 0;
  return Math.ceil(n / 4);
}

/**
 * Sum provider usage tokens when present; else estimate from prompt+reply chars.
 * @returns {{ tokens: number, estimated: boolean }}
 */
function resolveImportFixTokens({ usage, promptChars, replyChars } = {}) {
  const input =
    usage && typeof usage.input_tokens === "number" ? usage.input_tokens : null;
  const output =
    usage && typeof usage.output_tokens === "number" ? usage.output_tokens : null;
  if (input != null || output != null) {
    return {
      tokens: (input || 0) + (output || 0),
      estimated: false,
    };
  }
  const chars =
    (typeof promptChars === "number" ? promptChars : 0) +
    (typeof replyChars === "number" ? replyChars : 0);
  return { tokens: estimateTokensFromChars(chars), estimated: true };
}

/**
 * @returns {{ ok: true, value } | { ok: false, status: number, error: string }}
 */
function parseImportFixRequest(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, status: 400, error: "request body must be JSON" };
  }
  if (typeof body.text !== "string") {
    return { ok: false, status: 400, error: "text is required" };
  }
  const text = body.text;
  if (!text.trim()) {
    return { ok: false, status: 400, error: "text is required" };
  }
  if (text.length > IMPORT_MAP_MAX_TEXT) {
    return {
      ok: false,
      status: 400,
      error: `text must be at most ${IMPORT_MAP_MAX_TEXT} characters`,
    };
  }
  let unit;
  if (body.unit != null) {
    if (body.unit !== "lb" && body.unit !== "kg") {
      return { ok: false, status: 400, error: "unit must be 'lb' or 'kg'" };
    }
    unit = body.unit;
  }
  let problems;
  if (body.problems != null) {
    if (!Array.isArray(body.problems)) {
      return { ok: false, status: 400, error: "problems must be an array of strings" };
    }
    if (body.problems.length > MAX_PROBLEMS) {
      return {
        ok: false,
        status: 400,
        error: `problems must have at most ${MAX_PROBLEMS} items`,
      };
    }
    problems = [];
    for (const item of body.problems) {
      if (typeof item !== "string") {
        return {
          ok: false,
          status: 400,
          error: "problems must be an array of strings",
        };
      }
      const trimmed = item.trim();
      if (!trimmed) continue;
      problems.push(
        trimmed.length > MAX_PROBLEM_CHARS
          ? trimmed.slice(0, MAX_PROBLEM_CHARS)
          : trimmed
      );
      if (problems.length >= MAX_PROBLEMS) break;
    }
    if (problems.length === 0) problems = undefined;
  }
  return { ok: true, value: { text, unit, problems } };
}

/** Append the preview's problem list to a user message body. */
function formatProblemsForPrompt(problems) {
  if (!Array.isArray(problems) || problems.length === 0) return "";
  const lines = problems.map((p) => `- ${p}`);
  return [
    "",
    "The standard reader reported these problems - fix them if you can:",
    ...lines,
  ].join("\n");
}

/**
 * Palette-shaped stop errors for block drafts. max_tokens is its own code
 * so a truncated answer is never mistaken for block_invalid.
 */
function blockErrorForStopReason(stopReason) {
  if (stopReason === "refusal") {
    return { status: 422, body: { error: "block_refused" } };
  }
  if (stopReason === "max_tokens") {
    return {
      status: 422,
      body: {
        error: "block_truncated",
        message: "The model ran out of room.",
      },
    };
  }
  return null;
}

function buildBlockDraftSystemPrompt({ mode, unit, trainingSummary }) {
  const lines = [
    BLOCK_FORMAT_AI_INSTRUCTIONS,
    "",
    `Target unit for loads: ${unit}. Put "${unit}" in the block's unit field.`,
  ];
  if (mode === "generate") {
    lines.push(
      "",
      "Mode: generate. The user describes the block they want. Invent a coherent program that matches the description. Prefer loads grounded in the training summary when one is provided; otherwise use sensible intermediate-lifter defaults and omit weight when unsure.",
      "",
      "Scope - training blocks only:",
      "- Build a program only when the description is about the lifter's training, lifting technique/programming, or a LogChamp training block.",
      "- For anything else (code, general math, homework, trivia, other apps), do NOT invent a real program. Return a minimal valid block (one week, one day, one placeholder exercise) whose name is exactly " +
        JSON.stringify(OFF_TOPIC_BLOCK_NAME) +
        ". The server will reject it."
    );
    if (trainingSummary) {
      lines.push(
        "",
        "Training summary for this lifter (JSON, computed by LogChamp - quote numbers, do not invent PRs):",
        JSON.stringify(trainingSummary)
      );
    }
  } else {
    lines.push(
      "",
      "Mode: convert. Turn the user's messy text (notes, a PDF extract, a forum post, an AI dump) into LogChamp Block Format v1. Preserve the program's intent; do not invent weeks or exercises that are not implied."
    );
  }
  return lines.join("\n");
}

function buildBlockDraftMessages({ mode, text }) {
  const prefix =
    mode === "generate"
      ? "Describe the block you want:"
      : "Convert this into a LogChamp block:";
  return [{ role: "user", content: `${prefix}\n\n${text}` }];
}

/**
 * Cursor path: schema inlined in system text; Anthropic path uses
 * outputFormat separately.
 */
function buildCursorBlockDraftSystem({ mode, unit, trainingSummary }) {
  return [
    {
      type: "text",
      text: [
        buildBlockDraftSystemPrompt({ mode, unit, trainingSummary }),
        "",
        "Return ONLY one JSON object matching this schema. No prose before or after. A ```json fence is allowed.",
        JSON.stringify(BLOCK_FORMAT_JSON_SCHEMA),
      ].join("\n"),
    },
  ];
}

/**
 * Parse a provider answer into a candidate object. Cursor uses
 * extractFirstJsonText; Anthropic expects bare JSON from structured output.
 * @returns {{ ok: true, candidate } | { ok: false, error: string }}
 */
function parseBlockCandidate(raw, { provider } = {}) {
  let text = typeof raw === "string" ? raw : "";
  if (provider === "cursor") {
    const extracted = extractFirstJsonText(text);
    if (!extracted) {
      return { ok: false, error: "The model did not return a block." };
    }
    text = extracted;
  } else if (Array.isArray(raw)) {
    // Anthropic message.content blocks
    text = raw
      .filter((block) => block && block.type === "text" && typeof block.text === "string")
      .map((block) => block.text)
      .join("");
  }
  try {
    const candidate = JSON.parse(text);
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      return { ok: false, error: "The model did not return a block." };
    }
    return { ok: true, candidate };
  } catch {
    return { ok: false, error: "The model did not return a block." };
  }
}

/**
 * Validate a candidate against the block format. Returns the validated
 * result or a 422-shaped payload (first 10 errors).
 */
function validateDraftCandidate(candidate, unit) {
  const validated = validateBlockDraft(candidate, { targetUnit: unit });
  if (!validated.ok) {
    return {
      ok: false,
      status: 422,
      body: {
        error: "block_invalid",
        errors: validated.errors.slice(0, 10),
      },
    };
  }
  return {
    ok: true,
    block: validated.block,
    stats: validated.stats,
  };
}

module.exports = {
  looksLikeTable,
  chooseImportFixPath,
  importFixCostForTokens,
  estimateTokensFromChars,
  resolveImportFixTokens,
  parseImportFixRequest,
  formatProblemsForPrompt,
  MAX_PROBLEMS,
  MAX_PROBLEM_CHARS,
  IMPORT_FIX_MAX_COST,
  BLOCK_DRAFT_MAX_TEXT_CHARS,
  BLOCK_DRAFT_MAX_TOKENS,
  BLOCK_FORMAT_JSON_SCHEMA,
  OFF_TOPIC_BLOCK_NAME,
  blockErrorForStopReason,
  buildBlockDraftSystemPrompt,
  buildBlockDraftMessages,
  buildCursorBlockDraftSystem,
  parseBlockCandidate,
  validateDraftCandidate,
};
