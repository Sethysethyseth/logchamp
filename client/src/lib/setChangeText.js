/* Words for a fix an assistant made (AiSetChange). Numbers stay as logged:
   the unit is the device's own, like everywhere else. */

/** "160 lbs × 66, 2 RIR" */
function setWords(set, unit) {
  const load = set.weight == null ? "No weight" : `${set.weight} ${unit}`;
  const effort = [set.rir != null && `${set.rir} RIR`, set.rpe != null && `RPE ${set.rpe}`].filter(Boolean);
  return [set.reps == null ? load : `${load} × ${set.reps}`, ...effort].join(", ");
}

/** Whole set before and after, so an unchanged weight still gives context. */
export function setChangeLine(change, unit) {
  const now = { ...change.was, ...change.after };
  return `${change.exercise ?? "Lift"}, ${change.label.toLowerCase()}: ${setWords(change.was, unit)} → ${setWords(now, unit)}`;
}
