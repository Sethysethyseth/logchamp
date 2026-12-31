/* A drop set is one set: its row holds what you started with, `drops` the lighter steps after it. */

export const MAX_DROPS = 10; // the server's limit (numericValidators.js)

const typed = (v) => v != null && String(v).trim() !== "";
const toHundredths = (v) => Math.round(Number(v) * 100) / 100; // what the server keeps

/** The steps that count: weight and reps both in. Weight 0 is bodyweight: a pull-up after the belt comes off. */
export function realDrops(drops) {
  return (Array.isArray(drops) ? drops : [])
    .filter((d) => typed(d?.weight) && typed(d?.reps))
    .map((d) => ({ weight: toHundredths(d.weight), reps: toHundredths(d.reps) }))
    .filter((d) => d.weight >= 0 && d.reps > 0);
}

export const isDropSet = (set) => realDrops(set?.drops).length > 0;

/** Start and drops of a logged set, in order. */
export const stepsOf = (set) => [{ weight: Number(set.weight), reps: Number(set.reps) }, ...realDrops(set.drops)];

export const lifted = (steps) => steps.reduce((sum, s) => sum + s.weight * s.reps, 0);

/** Weight the drops of a set add on top of its own. */
export const dropsLifted = (set) => lifted(realDrops(set?.drops));

/** What to put on next: last time's step when it is lighter, else about 20% off, rounded to what a stack has. */
export function nextWeight(from, lastStep, unit = "lbs") {
  const now = Number(from);
  if (!(now > 0)) return "";
  if (lastStep && lastStep.weight < now) return String(lastStep.weight);
  const step = unit === "kg" ? 2.5 : 5;
  return String(Math.max(step, Math.min(now - step, Math.round((now * 0.8) / step) * step)));
}

/** One number for a step's weight and reps together (Epley): 150 x 9 and 145 x 11 are about the same work. */
export const stepScore = (s) => s.weight * (1 + s.reps / 30);

/**
 * Drop set against drop set, step by step (start with start, first drop with
 * first drop), on the steps both have. Not by pounds lifted: going up in weight
 * costs reps, and would read as getting weaker. Percent, or null when there is
 * nothing to compare. A bodyweight step compares on reps.
 */
export function dropGain(steps, before) {
  const n = Math.min(steps?.length ?? 0, before?.length ?? 0);
  if (n < 2) return null;
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    const onReps = !(steps[i].weight > 0 && before[i].weight > 0);
    sum += (onReps ? steps[i].reps / before[i].reps : stepScore(steps[i]) / stepScore(before[i])) - 1;
  }
  return (sum / n) * 100;
}

const MIN_WORKOUTS = 3;

/** One line over the graph. `days`: server analytics/dropSets.js, oldest first. */
export function dropsVerdict(days) {
  if (days.length < MIN_WORKOUTS) {
    const left = MIN_WORKOUTS - days.length;
    return { text: "Just started", was: `${left} more ${left === 1 ? "workout" : "workouts"} with one and you see a trend` };
  }
  const gain = Math.round(dropGain(days.at(-1).steps, days[0].steps) ?? 0);
  const since = new Date(days[0].date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  if (Math.abs(gain) < 3) return { text: "Holding steady", was: `since ${since}` };
  return { text: `${gain > 0 ? "Up" : "Down"} ${Math.abs(gain)}%`, was: `since ${since}` };
}
