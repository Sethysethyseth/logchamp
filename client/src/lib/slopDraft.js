import * as feedbackApi from "../api/feedbackApi.js";
import { buildSlopMessage, SLOP_CATEGORY } from "./slopCheck.js";

/**
 * What someone rates and types stays on the device until the server has it: a
 * reload, the app being killed, a logout or a dead connection must not eat it.
 * Two places per account:
 *   the draft - not sent yet. The meter opens with it; it is never sent by itself.
 *   waiting   - "Send it" was pressed and it did not arrive. A list, so a second
 *               one never replaces the first. They go out when the app opens.
 */
const draftKey = (userId) => `workoutdb-slop-draft:${userId}`;
const waitingKey = (userId) => `workoutdb-slop-waiting:${userId}`;
const WAITING_MAX = 20;

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode: it lives as long as the page does */
  }
}

/** `{ scores, note }` typed for this release and not sent, or null. */
export function loadSlopDraft(userId, releaseId) {
  const found = read(draftKey(userId));
  return found?.releaseId === releaseId ? { scores: found.scores || {}, note: found.note || "" } : null;
}

export function saveSlopDraft(userId, draft) {
  write(draftKey(userId), buildSlopMessage(draft.releaseId, draft.scores, draft.note) ? draft : null);
}

export function dropSlopDraft(userId, releaseId) {
  if (loadSlopDraft(userId, releaseId)) write(draftKey(userId), null);
}

const waiting = (userId) => {
  const list = read(waitingKey(userId));
  return Array.isArray(list) ? list.filter((d) => d?.id && d.releaseId) : [];
};

/** They changed it, or took it back, after it failed: the old words must not go out later. */
export function unsendSlop(userId, id) {
  const left = waiting(userId).filter((d) => d.id !== id);
  write(waitingKey(userId), left.length ? left : null);
}

const inFlight = new Set();

/** Send a draft; throws when it did not arrive, and then it waits. Trying again with the same `id` is the same one. */
export async function sendSlop(userId, draft, theme) {
  const message = buildSlopMessage(draft.releaseId, draft.scores, draft.note);
  if (!message) return;
  const id = draft.id || crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  write(waitingKey(userId), [...waiting(userId).filter((d) => d.id !== id), { ...draft, id }].slice(-WAITING_MAX));
  dropSlopDraft(userId, draft.releaseId);
  inFlight.add(id);
  try {
    await feedbackApi.createFeedback({
      category: SLOP_CATEGORY,
      message,
      pagePath: window.location.pathname,
      theme,
    });
    unsendSlop(userId, id);
  } finally {
    inFlight.delete(id);
  }
}

/** On opening the app: whatever could not be sent before, oldest first. */
export async function sendLeftoverSlop(userId, theme) {
  for (const draft of waiting(userId)) {
    if (inFlight.has(draft.id)) continue;
    try {
      await sendSlop(userId, draft, theme);
    } catch {
      /* it waits for next time */
    }
  }
}
