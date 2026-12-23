import { http } from "./http.js";

/* `scope` "regular" leaves block workouts out; without it everything counts.
   Home, the weekly report and the pickers never pass it. */
export function getSummary({ from, to, scope }) {
  const params = new URLSearchParams({ from, to });
  if (scope) params.set("scope", scope);
  return http(`/analytics/summary?${params.toString()}`);
}

export function getExerciseIndex({ scope } = {}) {
  return http(scope ? `/analytics/exercises?scope=${encodeURIComponent(scope)}` : "/analytics/exercises");
}

export function getExerciseDetail({ exerciseId, userExerciseId, from, to, scope }) {
  const params = new URLSearchParams();
  if (exerciseId) params.set("exerciseId", exerciseId);
  else if (userExerciseId != null) params.set("userExerciseId", String(userExerciseId));
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (scope) params.set("scope", scope);
  return http(`/analytics/exercise?${params.toString()}`);
}

export function getBlockRuns() {
  return http("/analytics/block-runs");
}

export function getBlockRunSummary(id) {
  return http(`/analytics/block-run/${encodeURIComponent(id)}`);
}
