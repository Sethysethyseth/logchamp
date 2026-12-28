import { daysAgo, indexRangeStats, parseExerciseParam, rangeStatsFor, serializeExerciseParam } from "./liftIdentity.js";
import { liftGain } from "./liftGain.js";

const move = (r) => Math.round(r.gain?.delta ?? 0);
const byMove = (a, b) => (b.gain?.delta ?? 0) - (a.gain?.delta ?? 0);

/**
 * Every lift with what it did in the range, sorted into where it is heading.
 * `exercises` is every lift ever logged; until it is in, the ones the summary
 * knows stand in for it. Pure.
 */
export function liftGroups(exercises, summary) {
  const inRange = summary?.perExercise ?? [];
  const stats = indexRangeStats(inRange);
  const fresh = new Set((summary?.prs ?? []).filter((p) => daysAgo(p.performedAt) < 7).map((p) => p.exerciseName));
  const rows = exercises ?? inRange.map((ex) => ({ identity: parseExerciseParam(ex.exerciseId), name: ex.name, lastPerformed: null }));
  const all = rows.map((row) => {
    const st = rangeStatsFor(row, stats);
    return {
      id: serializeExerciseParam(row.identity),
      name: row.name,
      st,
      gain: liftGain(st),
      pr: fresh.has(row.name),
      away: row.lastPerformed ? daysAgo(row.lastPerformed) : null,
    };
  });
  const near = all.filter((r) => r.st?.topSet);
  return {
    all: [...all].sort((a, b) => a.name.localeCompare(b.name)),
    up: near.filter((r) => move(r) > 0).sort(byMove),
    down: near.filter((r) => move(r) < 0).sort(byMove).reverse(),
    same: near.filter((r) => move(r) === 0),
    away: all.filter((r) => !r.st?.topSet).sort((a, b) => (a.away ?? 0) - (b.away ?? 0)),
  };
}
