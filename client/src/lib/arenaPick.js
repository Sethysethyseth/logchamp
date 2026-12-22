/* What an Analytics page has picked for the arena platform: a lift
 * (Strength, Exercises), one of its rep targets to load instead of its top
 * set, and a muscle (Muscles). Pages and ArenaStage both read
 * and write it, so a tap in either place shows in the other. In memory only. */

const EMPTY = Object.freeze({ lift: null, target: null, muscle: null });
let pick = EMPTY;
const listeners = new Set();

export function readArenaPick() {
  return pick;
}

/** Merge { lift } (exerciseId), { target } ({ name, reps, weight }) and / or { muscle } (name).
    null clears one, and another lift clears the target. */
export function setArenaPick(patch) {
  const next = { ...pick, ...patch };
  if (next.lift !== pick.lift && !("target" in patch)) next.target = null;
  if (next.lift === pick.lift && next.muscle === pick.muscle && next.target === pick.target) return;
  pick = next;
  listeners.forEach((fn) => fn());
}

export function subscribeArenaPick(onChange) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/**
 * The summary row on the platform: the picked lift when it has a top set in
 * range, else the biggest matched-effort gain, else the heaviest top set.
 */
export function pickedLift(perExercise, lift) {
  const rows = (Array.isArray(perExercise) ? perExercise : []).filter((ex) => ex?.topSet?.weight > 0);
  if (rows.length === 0) return null;
  const chosen = lift == null ? null : rows.find((ex) => ex.exerciseId === lift);
  if (chosen) return chosen;
  const gain = (ex) => ex.matchedEffortTrend?.delta ?? 0;
  return rows.reduce((a, b) => {
    if (gain(a) > 0 || gain(b) > 0) return gain(b) > gain(a) ? b : a;
    return b.topSet.weight > a.topSet.weight ? b : a;
  });
}
