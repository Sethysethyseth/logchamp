import { formatRepsValue } from "./repsDisplay.js";
import { formatEstimate, formatWeight, plainWeight } from "./weightDisplay.js";

/** "Jan 14". */
export function shortDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** A lift's number in its own metric: estimates to a whole unit, real loads as logged. */
export function liftNumber(metric) {
  return metric === "e1rm" ? (n) => formatEstimate(n) : (n) => formatWeight(n);
}

/** "185 lbs × 8", or the load alone when no reps are set. unit "" leaves the unit to a table's caption. */
export function setText(set, unit) {
  if (!set || set.weight == null) return null;
  const load = formatWeight(set.weight, unit).trim();
  return set.reps != null ? `${load} × ${Number(set.reps)}` : load;
}

/** "185 × 8", for where the unit is already said. */
export function plainSet(set) {
  return `${plainWeight(set.weight)}${set.reps != null ? ` × ${formatRepsValue(set.reps)}` : ""}`;
}
