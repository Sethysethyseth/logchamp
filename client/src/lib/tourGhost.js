/**
 * The ghost left behind by someone who bails on the What's New tour: the
 * rules and the stored state. One record per account on this device, for one
 * release: "haunted" (bailed) or "rested" (helped). No imports, so the server
 * unit lane can run the file as it is.
 */
const keyFor = (userId) => `workoutdb-tour-ghost:${userId}`;

/** The state a stored string holds for this release, or null. */
export function ghostStateFor(raw, releaseId) {
  try {
    const saved = JSON.parse(raw);
    if (saved?.releaseId !== releaseId) return null;
    return saved.state === "haunted" || saved.state === "rested" ? saved.state : null;
  } catch {
    return null;
  }
}

/** The state after the tour closes. On prod "rested" is final; off prod
 *  bailing always haunts, so the ghost can be looked at again. */
export function nextGhostState(current, helped, isProd) {
  if (helped) return "rested";
  if (current === "rested" && isProd) return "rested";
  return "haunted";
}

/** Not over a workout being logged. */
export function isGhostRoute(pathname) {
  return !/^\/(log-workout|sessions\/[^/]+)\/?$/.test(pathname);
}

const listeners = new Set();

export function subscribeGhost(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function loadGhostState(userId, releaseId) {
  try {
    return ghostStateFor(localStorage.getItem(keyFor(userId)), releaseId);
  } catch {
    return null;
  }
}

/** Call on every close of the tour. */
export function recordTourClosed(userId, releaseId, helped, isProd) {
  const state = nextGhostState(loadGhostState(userId, releaseId), helped, isProd);
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify({ releaseId, state }));
  } catch {
    /* quota / private mode: no ghost */
  }
  listeners.forEach((fn) => fn());
}

/** As if the tour had never been opened here (staging's restart button). */
export function forgetTour(userId) {
  try {
    localStorage.removeItem(keyFor(userId));
  } catch {
    /* private mode: nothing was kept */
  }
  listeners.forEach((fn) => fn());
}
