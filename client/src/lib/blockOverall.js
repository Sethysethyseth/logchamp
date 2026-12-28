/**
 * The whole block as one line. Every lift counts the same: each week is how far
 * the lifts are above where the plan set them in week 1, in percent. A lift you
 * have not logged that week never drags the line: what counts is how the logged
 * ones did against their own plan. Pure.
 */
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const pct = (v) => (v == null ? null : (v - 1) * 100);

export function blockOverall(summary) {
  const lifts = (summary?.lifts ?? []).map((l) => {
    const weeks = new Map((l.weeks ?? []).map((w) => [w.week, w]));
    const ahead = new Map((l.forecast?.weeks ?? []).map((w) => [w.week, w]));
    const base = (l.weeks ?? []).find((w) => w.plannedValue > 0)?.plannedValue ?? null;
    return { weeks, ahead, base };
  });
  const planned = lifts.filter((l) => l.base);
  if (!planned.length) return null;
  const rows = (summary.weeks ?? []).map(({ week, plannedSets, loggedSets }) => {
    const on = planned.filter((l) => l.weeks.get(week)?.plannedValue > 0);
    const plan = mean(on.map((l) => l.weeks.get(week).plannedValue / l.base));
    const against = (get) => {
      const share = mean(on.flatMap((l) => (get(l) == null ? [] : [get(l) / l.weeks.get(week).plannedValue])));
      return share == null || plan == null ? null : pct(plan * share);
    };
    const logged = on.filter((l) => l.weeks.get(week).actualValue != null).length;
    return {
      week,
      plan: pct(plan),
      you: against((l) => l.weeks.get(week).actualValue),
      partial: logged > 0 && logged < on.length ? `${logged} of ${on.length} lifts` : null,
      callLow: against((l) => l.weeks.get(week).predicted?.low),
      callHigh: against((l) => l.weeks.get(week).predicted?.high),
      ahead: against((l) => l.ahead.get(week)?.value),
      low: against((l) => l.ahead.get(week)?.low),
      high: against((l) => l.ahead.get(week)?.high),
      plannedSets,
      loggedSets,
    };
  });
  return trim(rows);
}

/** One lift, in the same shape. */
export function liftPoints(lift) {
  const ahead = new Map((lift.forecast?.weeks ?? []).map((w) => [w.week, w]));
  return trim(
    (lift.weeks ?? []).map((w) => ({
      week: w.week,
      plan: w.plannedValue,
      you: w.actualValue,
      partial: null,
      callLow: w.predicted?.low ?? null,
      callHigh: w.predicted?.high ?? null,
      ahead: ahead.get(w.week)?.value ?? null,
      low: ahead.get(w.week)?.low ?? null,
      high: ahead.get(w.week)?.high ?? null,
      top: w.top,
      plannedTop: w.plannedTop,
    }))
  );
}

/* The guess starts where your line ends. */
function trim(rows) {
  const last = rows.reduce((n, r) => (r.you != null ? r.week : n), 0);
  return rows.map((r) => (r.week <= last ? { ...r, ahead: null, low: null, high: null } : r));
}

export const lastYou = (rows) => rows.reduce((a, r) => (r.you != null ? r : a), null);
/** The highest week still to come. */
export const peakAhead = (rows) => rows.reduce((a, r) => (r.ahead != null && (!a || r.ahead > a.ahead) ? r : a), null);
