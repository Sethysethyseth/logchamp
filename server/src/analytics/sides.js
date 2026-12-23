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

module.exports = { countSets, foldSides };
