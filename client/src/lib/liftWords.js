import { formatEffort } from "./effortDisplay.js";
import { formatRepsValue } from "./repsDisplay.js";
import { formatWeight } from "./weightDisplay.js";

/** A lift's heaviest set in range: "170 lbs × 8". */
export function topSetText(ex) {
  const set = ex.topSet ?? ex.series[ex.series.length - 1];
  if (!set) return null;
  return set.reps != null ? `${formatWeight(set.weight)} × ${formatRepsValue(set.reps)}` : formatWeight(set.weight);
}

/** What a gain is measured against: "same effort, 2 reps left" ("same effort, 8 RPE" when it was logged in RPE) or "top set". */
export function gainBasis(gain, ex) {
  if (gain?.kind !== "effort") return "top set";
  const { rir, effortUnit } = ex.matchedEffortTrend ?? {};
  if (rir != null && effortUnit === "rpe") return `same effort, ${formatEffort({ rir, effortUnit })}`;
  return rir == null ? "same effort" : `same effort, ${formatRepsValue(rir)} ${Number(rir) === 1 ? "rep" : "reps"} left`;
}
