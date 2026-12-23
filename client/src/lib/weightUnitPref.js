const STORAGE_KEY = "workoutdb-weight-unit";

/** The unit the user picked, or null when they never did. */
export function chosenWeightUnit() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "kg" || raw === "lbs" ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Display-only weight-unit preference: declares what unit the user logs in.
 * Stored weights are unit-agnostic numbers and are NEVER converted.
 * Read from the device; lib/accountPrefs.js keeps it the same as the account's.
 */
export function loadWeightUnit() {
  return chosenWeightUnit() ?? "lbs";
}

/** @param {"lbs" | "kg"} unit */
export function saveWeightUnit(unit) {
  if (unit !== "lbs" && unit !== "kg") return;
  try {
    localStorage.setItem(STORAGE_KEY, unit);
  } catch {
    /* quota / private mode */
  }
}
