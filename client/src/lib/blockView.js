/**
 * What the Blocks side of Analytics decides and says, apart from drawing it.
 * Pure - no DOM, no React, no fetch, no clock. Numbers come from the server's
 * block summary (server/src/analytics/blockSummary.js); nothing is recomputed
 * here beyond an average for the headline.
 */

const DAY_MS = 86400000;
const list = (value) => (Array.isArray(value) ? value : []);
const time = (iso) => {
  const ms = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(ms) ? 0 : ms;
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Running first, then the ones trained most recently. */
export function sortRuns(runs) {
  const last = (r) => Math.max(time(r.lastWorkoutAt), time(r.startedAt));
  return list(runs)
    .filter(Boolean)
    .slice()
    .sort((a, b) => Number(Boolean(b.active)) - Number(Boolean(a.active)) || last(b) - last(a));
}

/**
 * Which of the three views is open.
 * A block link wins, then the view last tapped, then `auto` (see autoScope).
 * Blocks needs a block to show: with none left it reads as Regular.
 * Null = not known yet, keep the skeleton.
 */
export function scopeInView({ linkedBlock, saved, auto, runsReady, runCount }) {
  if (linkedBlock != null) return "blocks";
  const want = saved ?? auto;
  if (want === "blocks" && runsReady && runCount === 0) return "regular";
  return want ?? null;
}

/**
 * First visit, nothing tapped yet: Regular, unless a block is all there is in
 * the range. Decided once, so changing the range never moves you to another view.
 */
export function autoScope({ runCount, regularWorkouts, blockWorkouts }) {
  return runCount > 0 && regularWorkouts === 0 && blockWorkouts > 0 ? "blocks" : "regular";
}

/** "Running" / "Finished Nov 3", and how much of it was trained. */
export function runLine(run, formatDate) {
  const state = run.active ? "Running" : run.endedAt ? `Ended ${formatDate(run.endedAt)}` : "Ended";
  const parts = [state, plural(run.weeksTotal ?? 0, "week", "weeks")];
  if (run.workoutsDone != null) parts.push(plural(run.workoutsDone, "workout", "workouts"));
  return parts.join(" · ");
}

/** Average distance from the plan over the lifts that have one, one decimal. */
export function overallPace(lifts) {
  const paces = list(lifts).map((l) => l?.pace).filter((p) => Number.isFinite(p));
  if (paces.length === 0) return null;
  return {
    pct: Math.round((paces.reduce((a, b) => a + b, 0) / paces.length) * 10) / 10,
    lifts: paces.length,
  };
}

/**
 * Share of planned sets logged, over the days that are behind you: a day still
 * to come never counts against you, nor does one a stopped block never got to.
 */
export function setsDonePct(days) {
  const all = list(days);
  const reached = all.slice(0, all.map((d) => d.status).lastIndexOf("done") + 1);
  const past = reached.filter((d) => d.status === "done" || d.status === "skipped");
  const planned = past.reduce((n, d) => n + (d.plannedSets || 0), 0);
  if (planned === 0) return null;
  return Math.round((past.reduce((n, d) => n + (d.loggedSets || 0), 0) / planned) * 100);
}

/** 2.1 -> "+2.1%", -3 -> "−3%", 0 -> "0%". */
export function signedPct(pct) {
  if (!Number.isFinite(pct)) return "-";
  if (pct === 0) return "0%";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`;
}

export const STATUS_LABEL = { ahead: "Ahead", on: "On plan", behind: "Behind" };

/** Where the block ends if you keep your own rhythm, against the calendar plan. */
export function finishLine(finish, formatDate) {
  if (!finish?.date) return null;
  const late = Math.round((time(finish.date) - time(finish.plannedEnd)) / DAY_MS);
  const lead = `At your rhythm you finish ${formatDate(finish.date)}`;
  if (!finish.plannedEnd) return `${lead}.`;
  if (late > 1) return `${lead}, ${late} days after the plan.`;
  if (late < -1) return `${lead}, ${-late} days before the plan.`;
  return `${lead}, right with the plan.`;
}

/** A lift with any number to draw. */
export function hasGraph(lift) {
  return Boolean(lift?.forecast) || list(lift?.weeks).some((w) => w.top != null || w.plannedValue != null);
}

/**
 * Lifts worth a row, each with its average workout (`execution`) when one was
 * logged against the plan. Lifts without a graph go last.
 */
export function liftsToShow(lifts, fidelity) {
  const byKey = new Map(list(fidelity).map((row) => [row.exerciseId, row]));
  const rows = list(lifts).map((l) => ({ ...l, execution: byKey.get(l.key) ?? null }));
  return [...rows.filter(hasGraph), ...rows.filter((l) => !hasGraph(l) && l.execution)];
}

export function lastLogged(lift) {
  return list(lift?.weeks).reduce((last, w) => (w.actualValue != null ? w : last), null);
}

/**
 * The one line under a lift's name. `fmt` turns a number into the user's unit.
 */
export function liftLine(lift, fmt) {
  const what = lift.metric === "e1rm" ? "est. 1RM" : "top set";
  const last = lastLogged(lift);
  if (lift.forecast?.peak) {
    const { week, value } = lift.forecast.peak;
    if (last && value <= last.actualValue * 1.005) return `Holding around ${fmt(last.actualValue)} ${what}`;
    return `Heading for ~${fmt(value)} ${what} in week ${week}`;
  }
  if (!last) {
    const top = list(lift.weeks).reduce((a, w) => (w.plannedValue > (a?.plannedValue ?? 0) ? w : a), null);
    if (!top && lift.execution) return "No weights to graph";
    return top ? `Planned to reach ~${fmt(top.plannedValue)} ${what} in week ${top.week}` : "Not logged in this block yet";
  }
  if (lift.forecastReason === "needs-data") {
    return `${fmt(last.actualValue)} ${what} so far. Another week or two and it gets a forecast`;
  }
  const plan = last.plannedValue != null ? `, planned ${fmt(last.plannedValue)}` : "";
  return `Ended at ${fmt(last.actualValue)} ${what}${plan}`;
}

/** The board's cells: one row per week, one cell per planned day. */
export function boardRows(summary) {
  const sets = new Map(list(summary?.weeks).map((w) => [w.week, w]));
  const rows = new Map(list(summary?.weeks).map((w) => [w.week, []]));
  for (const day of list(summary?.days)) {
    if (!rows.has(day.week)) rows.set(day.week, []);
    rows.get(day.week).push(day);
  }
  return Array.from(rows, ([week, days]) => ({
    week,
    days,
    plannedSets: sets.get(week)?.plannedSets ?? 0,
    loggedSets: sets.get(week)?.loggedSets ?? 0,
  }));
}

export const DAY_STATUS = {
  done: "Done",
  open: "Started, not finished",
  next: "Up next",
  skipped: "Skipped",
  upcoming: "Planned",
};

/** What a tapped day says. */
export function dayLine(day, formatDate) {
  const name = day.name || `Day ${day.day}`;
  const bits = [DAY_STATUS[day.status] ?? ""];
  if (day.performedAt && (day.status === "done" || day.status === "open")) bits.push(formatDate(day.performedAt));
  bits.push(
    day.status === "done" || day.status === "open"
      ? `${day.loggedSets} of ${plural(day.plannedSets, "set", "sets")}`
      : plural(day.plannedSets, "set", "sets")
  );
  return { title: `Week ${day.week}, ${name}`, text: bits.filter(Boolean).join(" · ") };
}
