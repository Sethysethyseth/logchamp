/**
 * Which empty last-time rows the lifter removed on this device, so a reload
 * mid-workout does not bring them back. Keyed by workout + exercise.
 * Storage failures must never break the page.
 */

const keyFor = (sessionId, sessionExerciseId) => `workoutdb-quick-rows:${sessionId}:${sessionExerciseId}`;

/** @typedef {{ cap: number|null, sides: Record<string, "open"|"closed"> }} RowChoices */

/** @returns {RowChoices} cap: last-time rows to show (null = all); sides: see buildCanonicalQuickSlots */
export function loadRowChoices(sessionId, sessionExerciseId) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(sessionId, sessionExerciseId)));
    const sides = saved?.sides && typeof saved.sides === "object" ? saved.sides : {};
    return { cap: Number.isInteger(saved?.cap) && saved.cap > 0 ? saved.cap : null, sides };
  } catch {
    return { cap: null, sides: {} };
  }
}

/** @param {RowChoices} choices */
export function saveRowChoices(sessionId, sessionExerciseId, choices) {
  try {
    const key = keyFor(sessionId, sessionExerciseId);
    if (choices.cap == null && Object.keys(choices.sides).length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(choices));
  } catch {
    // Logging must still work if storage throws.
  }
}
