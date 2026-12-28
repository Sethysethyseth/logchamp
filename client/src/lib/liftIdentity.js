import { daysBefore } from "./workoutDay.js";

/* Lifts as the address, the exercise list and the summary know them. */

/** URL param: catalog id as-is, user exercises as `user:<id>`. */
export function serializeExerciseParam(identity) {
  if (!identity) return null;
  if (identity.userExerciseId != null) return `user:${identity.userExerciseId}`;
  if (identity.exerciseId) return identity.exerciseId;
  return null;
}

export function parseExerciseParam(raw) {
  if (!raw || typeof raw !== "string") return null;
  if (raw.startsWith("user:")) {
    const id = Number(raw.slice("user:".length));
    return Number.isInteger(id) ? { userExerciseId: id } : null;
  }
  return { exerciseId: raw };
}

export function daysAgo(isoDate) {
  return Math.max(0, daysBefore(new Date().setHours(24, 0, 0, 0), isoDate));
}

/** Range stats keyed by catalog id and by name, so a roster row (whole
    history) can show what happened inside the selected range. */
export function indexRangeStats(perExercise) {
  const byId = new Map();
  const byName = new Map();
  for (const ex of Array.isArray(perExercise) ? perExercise : []) {
    if (ex.exerciseId) byId.set(ex.exerciseId, ex);
    if (ex.name) byName.set(ex.name.toLowerCase(), ex);
  }
  return { byId, byName };
}

export function rangeStatsFor(row, stats) {
  const id = row.identity?.exerciseId;
  if (id && stats.byId.has(id)) return stats.byId.get(id);
  return stats.byName.get(String(row.name || "").toLowerCase()) || null;
}
