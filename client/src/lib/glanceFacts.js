/**
 * What the tabs' glances say, from data the pages already hold. Pure - no
 * DOM, no React, no fetch.
 */

import { pickedLift } from "./arenaPick.js";
import { workoutDay } from "./workoutDay.js";

const DAY_MS = 86400000;
const MILESTONES = [1, 100, 1000];
const list = (value) => (Array.isArray(value) ? value : []);

/** The last seven days up to the coming midnight, oldest first: which had a workout, and how many workouts in all. */
export function lastSevenDays(sessions, now = new Date()) {
  const midnight = new Date(now).setHours(24, 0, 0, 0);
  const days = [false, false, false, false, false, false, false];
  let workouts = 0;
  for (const session of list(sessions)) {
    const at = workoutDay(session);
    if (at == null) continue;
    const ago = Math.floor((midnight - at) / DAY_MS);
    if (ago < 0 || ago > 6) continue;
    days[6 - ago] = true;
    workouts += 1;
  }
  return { days, workouts };
}

/** Each lift of a workout: { name, sets, weight, reps, even }. `weight` / `reps` are its heaviest set; `even` = every set was that one. */
export function sessionLifts(session) {
  const lifts = new Map();
  for (const set of list(session?.sets)) {
    const name = set?.sessionExercise?.exerciseName;
    if (!name) continue;
    const weight = set.weight == null ? null : Number(set.weight);
    const reps = set.reps == null ? null : Number(set.reps);
    const lift = lifts.get(name);
    if (!lift) {
      lifts.set(name, { name, sets: 1, weight, reps, even: true });
      continue;
    }
    lift.sets += 1;
    if (weight === lift.weight && reps === lift.reps) continue;
    lift.even = false;
    if ((weight ?? -1) > (lift.weight ?? -1) || (weight === lift.weight && (reps ?? 0) > (lift.reps ?? 0))) {
      lift.weight = weight;
      lift.reps = reps;
    }
  }
  return [...lifts.values()];
}

/** The next milestone (first workout, then the two banners): { at, left }, or null once all three hang. */
export function nextMilestone(workouts) {
  const n = Number(workouts) || 0;
  const at = MILESTONES.find((m) => m > n);
  return at == null ? null : { at, left: at - n };
}

/**
 * Library's one block: the running one; else the paused one with the fewest
 * days left, the latest left of those; else one ready to start; else none.
 * @returns {{ kind: "running" } | { kind: "paused", block: object, leftOff: object } | { kind: "ready", block: object } | { kind: "none" }}
 */
export function libraryPick({ activeRun = null, blocks = [], leftOff = {} } = {}) {
  if (activeRun) return { kind: "running" };
  const ready = list(blocks).filter((b) => b && !b.isDraft);
  const daysLeft = (run) =>
    run.totalDays != null && run.doneDays != null ? run.totalDays - run.doneDays : Number.MAX_SAFE_INTEGER;
  const paused = ready
    .filter((b) => leftOff[b.id])
    .sort((a, b) => {
      const [x, y] = [leftOff[a.id], leftOff[b.id]];
      return daysLeft(x) - daysLeft(y) || (Date.parse(y.endedAt ?? "") || 0) - (Date.parse(x.endedAt ?? "") || 0);
    });
  if (paused.length) return { kind: "paused", block: paused[0], leftOff: leftOff[paused[0].id] };
  return ready.length ? { kind: "ready", block: ready[0] } : { kind: "none" };
}

/** Whether Analytics has a lift or a muscle to show under the arena. */
export const hasGlance = (summary) =>
  Boolean(pickedLift(summary?.perExercise, null)) || list(summary?.perMuscle).some((m) => Number(m?.effectiveSets) > 0);
