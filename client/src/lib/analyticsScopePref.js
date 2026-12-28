const STORAGE_KEY = "workoutdb-analytics-scope";

/**
 * Whether Analytics > Lifts counts block workouts ("all") or leaves them out
 * ("regular"), on this device. Null until you flip the switch. "blocks" is a
 * value older versions stored; blocks have their own tab now.
 */
export function loadAnalyticsScope() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "regular" || raw === "all" ? raw : null;
  } catch {
    return null;
  }
}

/** @param {"regular" | "all"} scope */
export function saveAnalyticsScope(scope) {
  try {
    localStorage.setItem(STORAGE_KEY, scope);
  } catch {
    /* quota / private mode */
  }
}
