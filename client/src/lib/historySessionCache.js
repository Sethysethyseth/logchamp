/**
 * Last History list, held in memory for the life of the page. Back from a
 * session can paint the row on the first frame so the shrink starts with
 * the route fade, instead of waiting on a refetch. Dies on a full reload.
 */

let sessions = null;
let owner = 0;

export function peekHistorySessions() {
  return sessions;
}

/** Ask before a request, hand it to putHistorySessions after: a sign-out in between drops the answer. */
export function historyOwner() {
  return owner;
}

export function putHistorySessions(list, from = owner) {
  if (from !== owner) return;
  sessions = Array.isArray(list) ? list : [];
}

export function forgetHistorySessions() {
  owner += 1;
  sessions = null;
}
