import { http } from "./http.js";

/* `scope` "regular" leaves block workouts out; without it everything counts.
   Home, the weekly report and the pickers never pass it.
   A record is something you lifted (Seth, Dec 28, 2026): 1RM guesses are left out
   here, once, so every screen counts the same ones. They live in a lift's Rep maxes. */
export async function getSummary({ from, to, scope }) {
  const params = new URLSearchParams({ from, to });
  if (scope) params.set("scope", scope);
  const summary = await http(`/analytics/summary?${params.toString()}`);
  return Array.isArray(summary?.prs) ? { ...summary, prs: summary.prs.filter((pr) => pr.type !== "e1rmPR") } : summary;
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
