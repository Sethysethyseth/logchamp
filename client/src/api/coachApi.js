import { http } from "./http.js";
import { HOSTED_AI } from "../lib/featureFlags.js";

/**
 * In-app AI client (ai-layer.md Lane B): status, own key, palette and import
 * help. Request paths stay under /coach; the server routes are not renamed.
 */

/** Hard client timeout for AI calls (import map, import fix, palette). */
export const AI_CALL_TIMEOUT_MS = 120_000;

export const AI_TIMEOUT_MESSAGE =
  "The AI took too long. Try again in a moment.";

export class CoachError extends Error {
  constructor(code, message, { status = null, limit = null, used = null, nextAvailableAt = null } = {}) {
    super(message);
    this.name = "CoachError";
    this.code = code;
    this.status = status;
    this.limit = limit;
    this.used = used;
    this.nextAvailableAt = nextAvailableAt;
  }
}

/** Plain-language copy per failure code; the UI never shows a raw code. */
export function coachErrorMessage(code, fallback) {
  switch (code) {
    case "rate_limited":
      return (fallback && String(fallback).trim()) ||
        "AI is taking a breather - try again in a few minutes.";
    case "invalid_key":
      return "Anthropic rejected that key. Check it under Profile, AI access.";
    case "bad_key_format":
      return "That key doesn't look right. Anthropic keys start with sk-ant-.";
    case "overloaded":
      return "The model is busy right now. Try again in a moment.";
    case "refusal":
      return "AI can't answer that one.";
    case "no_consent":
      return "AI access is off. Turn it on under Profile, AI access.";
    case "coach_unavailable":
      return "AI isn't available on this server yet.";
    case "weekly_limit":
      return "You've used this week's AI uses.";
    case "block_invalid":
      return "The AI draft wasn't a valid block. Try again or paste it yourself.";
    case "block_truncated":
      return "AI ran out of room drafting that block. Try a shorter description.";
    case "block_refused":
      return "AI can't draft that one.";
    case "import_map_invalid":
      return "AI couldn't map that layout. Try again or rename a few headers.";
    case "import_map_truncated":
      return "AI ran out of room reading that layout. Try a shorter sample.";
    case "import_map_refused":
      return "AI can't read that layout.";
    case "network":
      return "Couldn't reach LogChamp. Check your connection and try again.";
    default:
      return fallback || "Couldn't reach the AI model. Try again.";
  }
}

/**
 * Status JSON. `weeklyCap` is set when the hosted weekly limit applies, else null.
 * `help.available` is true when a provider key resolves, whether or not AI access is on.
 * `available` stays consent plus a resolved key.
 */
const COACH_BREATHER =
  "AI is taking a breather - try again in a few minutes.";

/** Server copy on a 429, or the calm breather line when the body has none. */
export function messageFrom429(body) {
  const message = body && typeof body.message === "string" ? body.message.trim() : "";
  return message || COACH_BREATHER;
}

export async function getCoachStatus() {
  try {
    const status = await http("/coach/status");
    if (!HOSTED_AI && status?.source === "hosted") {
      return {
        ...status,
        available: false,
        help: { available: false },
        source: null,
        reason: status.consentGranted ? "no_key" : status.reason,
        weeklyCap: null,
      };
    }
    return status;
  } catch (err) {
    if (err && err.status === 429) {
      const body = err.body || null;
      throw new CoachError("rate_limited", messageFrom429(body), {
        status: 429,
        limit: body && body.limit,
        used: body && body.used,
        nextAvailableAt: body && body.nextAvailableAt,
      });
    }
    throw err;
  }
}

/** Store the user's Anthropic key. The server encrypts it and returns { saved, last4 }. */
export function saveCoachKey(key) {
  return http("/coach/key", { method: "PUT", body: { key } });
}

/** Forget the stored key. Resolves with an empty body (204). */
export function deleteCoachKey() {
  return http("/coach/key", { method: "DELETE" });
}

/** Generate a palette from a description; resolves { palette, source }. */
export function generatePalette({ description, signal } = {}) {
  return http("/coach/palette", {
    method: "POST",
    body: { description },
    signal,
  });
}

/**
 * Ask AI to map a spreadsheet layout to an import recipe.
 * Resolves { recipe }. Costs 3 weekly AI uses when hosted-capped.
 */
export function coachImportMap({ text, unit, signal } = {}) {
  return http("/coach/import-map", {
    method: "POST",
    body: unit ? { text, unit } : { text },
    signal,
  });
}

/**
 * Have AI fix an import file (bkr3). Table text -> recipe; prose -> block.
 * Resolves { kind, recipe|block, stats?, cost, remaining }. Costs 1-4 uses.
 */
export function coachImportFix({ text, unit, problems, signal } = {}) {
  const body = { text };
  if (unit) body.unit = unit;
  if (Array.isArray(problems) && problems.length > 0) body.problems = problems;
  return http("/coach/import-fix", {
    method: "POST",
    body,
    signal,
  });
}
