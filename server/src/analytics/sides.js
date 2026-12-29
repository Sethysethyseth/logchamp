// A one-sided lift is logged as a left row and a right row, and planned as one
// set. Anything measured against a plan counts the pair once. Pure.

function mean(values) {
  const nums = values.filter((v) => v != null);
  return nums.length === 0 ? null : nums.reduce((a, b) => a + b, 0) / nums.length;
}

const sideOf = (side) => (side === "L" || side === "R" ? side : null);

/** Sets of ONE exercise in one session: plain rows plus left / right pairs. */
function countSets(sets) {
  let plain = 0;
  let left = 0;
  let right = 0;
  for (const set of sets) {
    const side = sideOf(set.side);
    if (side === "L") left += 1;
    else if (side === "R") right += 1;
    else plain += 1;
  }
  return plain + Math.max(left, right);
}

/**
 * Enriched-set inputs of one exercise in one session, in logged order, with
 * the nth left and the nth right folded into one entry (their average). A
 * side without its other half stands alone.
 */
function foldSides(inputs) {
  const out = [];
  const waiting = { L: [], R: [] };
  for (const input of inputs) {
    const side = sideOf(input.side);
    if (!side) {
      out.push(input);
      continue;
    }
    const other = waiting[side === "L" ? "R" : "L"].shift();
    if (other === undefined) {
      waiting[side].push(out.length);
      out.push(input);
      continue;
    }
    const first = out[other];
    out[other] = {
      ...first,
      side: null,
      weight: mean([first.weight, input.weight]),
      reps: mean([first.reps, input.reps]),
      effortRir: mean([first.effortRir, input.effortRir]),
    };
  }
  return out;
}

/**
 * Left against right over time: per workout, each side's best 1RM guess and the
 * set it came from. 1RM guesses, so 70 x 10 against 70 x 8 is a difference too.
 *
 * @param {object[]} sets enriched sets of ONE exercise
 * @returns {{ date: string, left: object|null, right: object|null }[]|null}
 *   oldest first; null when the lift was never logged by side
 */
function buildSideHistory(sets) {
  const days = new Map();
  for (const set of sets) {
    const side = sideOf(set.input.side);
    const e1rm = set.metrics.e1rm?.epley ?? null;
    if (!side || e1rm === null) continue;
    const at = set.performedAt.getTime();
    if (!days.has(at)) days.set(at, { date: set.performedAt.toISOString(), left: null, right: null });
    const day = days.get(at);
    const key = side === "L" ? "left" : "right";
    if (day[key] === null || e1rm > day[key].e1rm) {
      day[key] = { weight: set.input.weight, reps: set.input.reps, e1rm };
    }
  }
  if (days.size === 0) return null;
  const rounded = (s) => s && { ...s, e1rm: Math.round(s.e1rm * 100) / 100 };
  return [...days.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, day]) => ({ ...day, left: rounded(day.left), right: rounded(day.right) }));
}

/**
 * The sets of ONE exercise by how they were logged: left, right, and `both` for
 * the ones without a side. `both` stays its own group and never counts toward
 * an arm: on a machine it is usually the two together. Null = never by side.
 */
function splitBySide(sets) {
  const out = { left: [], right: [], both: [] };
  for (const set of sets) {
    const side = sideOf(set.input.side);
    out[side === "L" ? "left" : side === "R" ? "right" : "both"].push(set);
  }
  return out.left.length + out.right.length === 0 ? null : out;
}

module.exports = { countSets, foldSides, buildSideHistory, splitBySide };
