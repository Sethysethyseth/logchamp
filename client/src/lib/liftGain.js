/* The one gain number a lift shows on Strength and Exercises: what it gained at
 * the same effort, else first to last top set. Imports nothing. */

/**
 * @param {{ matchedEffortTrend?: { delta?: number|null }|null,
 *           topSetSeries?: { weight: number }[]|null }|null|undefined} ex
 * @returns {{ delta: number, kind: "effort"|"top" }|null}
 */
export function liftGain(ex) {
  const matched = ex?.matchedEffortTrend?.delta;
  if (matched != null) return { delta: matched, kind: "effort" };
  const series = ex?.topSetSeries;
  if (Array.isArray(series) && series.length >= 2) {
    return { delta: series[series.length - 1].weight - series[0].weight, kind: "top" };
  }
  return null;
}
