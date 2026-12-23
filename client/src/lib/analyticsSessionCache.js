/**
 * Analytics responses for this browser session, one per view
 * (regular / all) and range, plus whether the full entrance has already played. A return visit paints the cached
 * summary at once (stale-while-revalidate) and replays the entrance faster;
 * the first view and a range change play it at full pace. Dies on a full
 * reload.
 */

const byKey = new Map();
let runs = null;
let auto = null;
let entrancePlayed = false;
let quiet = false;

export function peekAnalytics(weeks, scope) {
  return byKey.get(`${scope}:${weeks}`) ?? null;
}

export function putAnalytics(weeks, scope, summary) {
  byKey.set(`${scope}:${weeks}`, summary);
}

/** The block runs last loaded, or null before the first load. */
export function peekRuns() {
  return runs;
}

export function putRuns(next) {
  runs = next;
}

/** The view opened for you before you had tapped one (blockView.autoScope). */
export function peekAutoScope() {
  return auto;
}

export function putAutoScope(next) {
  auto = next;
}

export function hasPlayedEntrance() {
  return entrancePlayed;
}

export function markEntrancePlayed() {
  entrancePlayed = true;
}

/** Read by CountUp during render. AnalyticsPage sets it before its children. */
export function analyticsQuiet() {
  return quiet;
}

export function setAnalyticsQuiet(next) {
  quiet = Boolean(next);
}

export function clearAnalyticsCache() {
  byKey.clear();
  runs = null;
  auto = null;
}
