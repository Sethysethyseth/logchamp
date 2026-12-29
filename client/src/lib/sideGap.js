/* Left against right, in percent. How it reads was settled in
   docs/specs/strength-score-per-side.md: under 5% is balanced, over 10% leads. */

const EVEN_BELOW = 5;
const LEADS_ABOVE = 10;
export const SIDES_NEED = 3;

/** How much stronger one side is than the other: above 0 the right, below 0 the left. */
export function sideGap(left, right) {
  if (!(left > 0) || !(right > 0)) return null;
  return right >= left ? (right / left - 1) * 100 : -(left / right - 1) * 100;
}

/** "right +7%", "left +4%", "even". */
export function gapText(gap) {
  const size = Math.round(Math.abs(gap));
  return size === 0 ? "even" : `${gap > 0 ? "right" : "left"} +${size}%`;
}

/** The workouts with both sides in them. */
export const bothSides = (days) => days.filter((d) => d.left && d.right);

/**
 * What these workouts say together: each side's best against the other's.
 * @param {{ left: {e1rm: number}|null, right: {e1rm: number}|null }[]} days
 * @returns {{ gap: number|null, text: string, was: string|null }} gap null: too few to say
 */
export function sidesVerdict(days) {
  const both = bothSides(days);
  if (both.length < SIDES_NEED) {
    const left = SIDES_NEED - both.length;
    return { gap: null, text: `Log both sides in ${left} more ${left === 1 ? "workout" : "workouts"} to compare them`, was: null };
  }
  const best = (side) => Math.max(...both.map((d) => d[side].e1rm));
  const gap = sideGap(best("left"), best("right"));
  const size = Math.round(Math.abs(gap));
  const side = gap > 0 ? "Right" : "Left";
  let text = `${side} leads by ${size}%`;
  if (size === 0) text = "Balanced";
  else if (size < EVEN_BELOW) text = `Balanced, ${side.toLowerCase()} +${size}%`;
  else if (size <= LEADS_ABOVE) text = `${side} is slightly stronger, ${size}%`;
  const [first, last] = [both[0], both[both.length - 1]].map((d) => gapText(sideGap(d.left.e1rm, d.right.e1rm)));
  return { gap, text, was: first === last ? null : `${first} at the start, ${last} last time` };
}
