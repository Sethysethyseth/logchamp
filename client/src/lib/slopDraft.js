import * as feedbackApi from "../api/feedbackApi.js";
import { buildSlopMessage, SLOP_CATEGORY } from "./slopCheck.js";

/**
 * Slop scores wait on the device until the server has them: a reload, the
 * app being killed, a logout or a dead connection must not eat them. One
 * draft per account, gone once it is sent.
 */
const keyFor = (userId) => `workoutdb-slop-draft:${userId}`;

function read(userId) {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    const draft = raw ? JSON.parse(raw) : null;
    return draft?.releaseId ? { raw, draft } : null;
  } catch {
    return null;
  }
}

/** `{ scores, note }` left over from this release's tour, or null. */
export function loadSlopDraft(userId, releaseId) {
  const found = read(userId)?.draft;
  return found?.releaseId === releaseId ? { scores: found.scores || {}, note: found.note || "" } : null;
}

export function saveSlopDraft(userId, draft) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(draft));
  } catch {
    /* quota / private mode: the scores live as long as the tour does */
  }
}

/** They took it all back: a deleted note must not go out later. */
export function dropSlopDraft(userId, releaseId) {
  if (loadSlopDraft(userId, releaseId)) localStorage.removeItem(keyFor(userId));
}

let sending = false;

/** Send a draft; throws when it did not arrive, and then it stays for next time. */
export async function sendSlop(userId, draft, theme) {
  const message = buildSlopMessage(draft.releaseId, draft.scores, draft.note);
  const raw = read(userId)?.raw;
  sending = true;
  try {
    if (message) {
      await feedbackApi.createFeedback({
        category: SLOP_CATEGORY,
        message,
        pagePath: window.location.pathname,
        theme,
      });
    }
    // Not if a newer one was written meanwhile.
    if (raw && read(userId)?.raw === raw) localStorage.removeItem(keyFor(userId));
  } finally {
    sending = false;
  }
}

/** On opening the app: whatever an earlier tour could not send. */
export function sendLeftoverSlop(userId, theme) {
  const found = sending ? null : read(userId);
  if (found) sendSlop(userId, found.draft, theme).catch(() => {});
}
