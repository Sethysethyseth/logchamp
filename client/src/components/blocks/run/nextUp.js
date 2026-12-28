import { isRunFinished } from "./dayStatusTiles.js";

/** What the running block (blockRunApi.getActiveBlockRun) wants next. */
export function nextUp({ block, progress }) {
  const weeks = progress?.weeks ?? [];
  const next = progress?.nextDay ?? null;
  const day = next && weeks.find((w) => w.order === next.weekOrder)?.days?.find((d) => d.order === next.workoutOrder);
  return {
    name: block?.name?.trim() || "Block",
    weeks,
    next: day ? next : null,
    day: day ? day.name || `Day ${day.order}` : null,
    where: weeks.length ? `week ${progress.currentWeekOrder ?? next?.weekOrder ?? weeks.length} of ${weeks.length}` : "",
    done: isRunFinished(progress),
  };
}
