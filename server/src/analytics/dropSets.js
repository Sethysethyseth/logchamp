// A drop set is ONE set: what you started with (the set row itself, weight and
// reps), then lighter steps with no rest, kept on the row as `drops`. Records,
// top sets, 1RM guesses, set counts and plans only ever read the row, so a
// lighter step can never look like lost strength. Pure.

/** The steps that count: weight and reps both filled in, in order. Weight 0 is bodyweight. */
function realDrops(drops) {
  if (!Array.isArray(drops)) return [];
  return drops
    .filter((d) => d?.weight != null && d?.reps != null)
    .map((d) => ({ weight: Number(d.weight), reps: Number(d.reps) }))
    .filter((d) => d.weight >= 0 && d.reps > 0);
}

/** Sets a week: every step is a full set (Seth, Dec 30, 2026). A drop set with two drops is 3. */
const setCredit = (drops) => 1 + realDrops(drops).length;

const lifted = (steps) => steps.reduce((sum, s) => sum + s.weight * s.reps, 0);

/**
 * Drop sets against drop sets: the heaviest one of each workout (most weight moved when tied).
 *
 * @param {object[]} sets enriched sets of ONE exercise
 * @returns {{ date: string, total: number, steps: { weight: number, reps: number }[] }[]|null}
 *   oldest first; null when the lift never had one
 */
function buildDropHistory(sets) {
  const days = new Map();
  for (const set of sets) {
    const drops = realDrops(set.input.drops);
    const { weight, reps } = set.input;
    if (!drops.length || !(weight > 0) || !(reps > 0)) continue;
    const steps = [{ weight, reps }, ...drops];
    const total = lifted(steps);
    const at = set.performedAt.getTime();
    const best = days.get(at);
    if (!best || weight > best.steps[0].weight || (weight === best.steps[0].weight && total > best.total)) days.set(at, { date: set.performedAt.toISOString(), total, steps });
  }
  return days.size ? [...days.entries()].sort(([a], [b]) => a - b).map(([, day]) => day) : null;
}

/** How hard they were: the start by its own RIR, each drop as a set to failure. Null without an RIR. */
const hardCredit = (set) =>
  set.metrics.stimulusMultiplier === null ? null : set.metrics.stimulusMultiplier + setCredit(set.input.drops) - 1;

module.exports = { realDrops, setCredit, hardCredit, buildDropHistory };
