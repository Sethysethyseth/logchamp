const STORAGE_KEY = "workoutdb-analytics-scope";

/* regular = workouts outside any block, blocks = one block at a time,
   all = everything together. */
const VALID = new Set(["regular", "blocks", "all"]);

/**
 * The Analytics view you last tapped, on this device. Null until you tap one:
 * nothing is chosen for you and then remembered (same pattern as
 * analyticsRangePref).
 */
export function loadAnalyticsScope() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return VALID.has(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** @param {"regular" | "blocks" | "all"} scope */
export function saveAnalyticsScope(scope) {
  if (!VALID.has(scope)) return;
  try {
    localStorage.setItem(STORAGE_KEY, scope);
  } catch {
    /* quota / private mode */
  }
}
