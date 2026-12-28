/**
 * Arena view: what stands on the platform for each Analytics view, and the
 * two lines the scoreboard says about it, from the summary the page already
 * holds. Pure - no DOM, no React, no fetch.
 *
 * Strength and Exercises share one: the picked lift's gear, loaded to its top
 * set or to the rep target you tapped. Muscles: the figure, front and back. Execution: a stack of plates per
 * planned lift.
 */

import { pickedLift } from "./arenaPick.js";
import { ledFit } from "./arenaSheet.js";
import { buildExecutionVerdict } from "./executionVerdict.js";
import { boardName, gearFor } from "./liftGear.js";

const NOT_PAIRED = "not enough paired data";
const ON_PLAN = "executed right on plan";
const MAX_STACKS = 6;

const list = (value) => (Array.isArray(value) ? value : []);

/* One decimal at most, `.0` dropped: 225 -> "225", 102.5 -> "102.5". */
function short(n) {
  const s = (Number(n) || 0).toFixed(1);
  return s.endsWith(".0") ? s.slice(0, -2) : s;
}

/* The figure's names where the server says it another way. */
const FIGURE = { abs: "abdominals" };
const figureName = (muscle) => {
  const name = String(muscle ?? "").toLowerCase();
  return FIGURE[name] || name;
};

const MUSCLE_LED = {
  "middle back": "MID BACK",
  "lower back": "LOW BACK",
  quadriceps: "QUADS",
  hamstrings: "HAMS",
  shoulders: "DELTS",
  abdominals: "ABS",
};
const muscleLed = (name) => MUSCLE_LED[figureName(name)] || ledFit(name, 9);

/* A muscle is "due" once it has waited this many days. */
const DUE_DAYS = 5;
const BOARD_CHARS = 9;

/** The board's other face on Muscles: who has waited longest (ties: the one with less work). Null when nobody has. */
function dueLines(rows) {
  const waiting = rows
    .filter((m) => Number.isFinite(m?.daysSinceLast) && m.daysSinceLast >= DUE_DAYS)
    .sort((a, b) => b.daysSinceLast - a.daysSinceLast || (Number(a.effectiveSets) || 0) - (Number(b.effectiveSets) || 0))[0];
  if (!waiting) return null;
  const name = muscleLed(waiting.muscle);
  const days = Math.round(waiting.daysSinceLast);
  const lead = `DUE ${name}`;
  return lead.length <= BOARD_CHARS ? [lead, `${days} DAYS`] : [name, `DUE ${days} D`];
}

/** The board's two lines for a rep target: "BENCH", "3RM 245". */
export function targetLines({ name, reps, weight, done = false }) {
  return [boardName(name), done ? `${short(weight)} X ${reps}` : `${reps}RM ${short(weight)}`];
}

function targetStand(target) {
  const { name, reps, weight } = target;
  return { key: `target ${name} ${reps} ${weight}`, lines: targetLines(target), gear: gearFor(name), weight, name };
}

function liftStand(summary, lift) {
  const ex = pickedLift(summary.perExercise, lift);
  if (!ex) return null;
  const weight = Number(ex.topSet.weight);
  const reps = ex.topSet.reps != null ? Math.round(Number(ex.topSet.reps)) : null;
  const gear = gearFor(ex.name);
  return {
    key: `lift ${ex.exerciseId} ${weight}`,
    lines: [boardName(ex.name), reps == null ? short(weight) : `${short(weight)} X ${reps}`],
    gear,
    weight,
    from: Number(list(ex.topSetSeries)[0]?.weight) || null, // where this range started
    name: ex.name,
  };
}

function muscleStand(summary, muscle) {
  const rows = list(summary.perMuscle);
  const sets = (m) => Number(m?.effectiveSets) || 0;
  const top = rows.reduce((a, b) => (a && sets(a) >= sets(b) ? a : b), null);
  if (!top || sets(top) <= 0) return null;
  const heat = {};
  for (const m of rows) heat[figureName(m.muscle)] = sets(m) / sets(top);
  const shown = muscle == null ? top : rows.find((m) => figureName(m.muscle) === figureName(muscle));
  const n = short(sets(shown));
  const lines = [muscleLed(muscle ?? top.muscle), `${n} ${n === "1" ? "SET" : "SETS"}`];
  const due = muscle == null ? dueLines(rows) : null;
  return {
    // The same figure however many muscles get tapped: only the range brings a new one.
    key: `body ${rows.map((m) => `${m.muscle}${sets(m)}`).join()}`,
    lines,
    ...(due ? { faces: [lines, due] } : {}),
    bodies: { heat, selected: muscle == null ? null : figureName(muscle) },
    name: muscle ?? top.muscle,
  };
}

function planStand(summary) {
  const rows = [];
  for (const row of list(summary.execution)) {
    const verdict = buildExecutionVerdict({
      loadAdherence: row?.loadAdherence ?? null,
      volumeAdherence: row?.volumeAdherence ?? null,
      effortDrift: row?.effortDrift ?? null,
    });
    if (verdict !== NOT_PAIRED) rows.push({ done: row.volumeAdherence ?? 1, ok: verdict === ON_PLAN });
  }
  if (!rows.length) return null;
  const pct = Math.round((rows.filter((r) => r.ok).length / rows.length) * 100);
  const plan = rows.slice(0, MAX_STACKS);
  return { key: `plan ${JSON.stringify(plan)}`, lines: ["ON PLAN", `${pct}%`], plan };
}

/** A view with nothing to show: an empty platform and its own name on the board. */
export function emptyStand(view, loading = false) {
  return { key: "", lines: [String(view).toUpperCase(), loading ? "" : "--"] };
}

/**
 * The platform for one Analytics view.
 * `pick` is lib/arenaPick.js's { lift, target, muscle }.
 * `faces`: the board turns between these; without it the board stays on `lines`.
 * @returns {{ key: string, lines: [string, string], faces?: [string, string][], name?: string,
 *   gear?: string, weight?: number,
 *   bodies?: { heat: Record<string, number>, selected: string | null },
 *   plan?: { done: number, ok: boolean }[] }}
 */
export function platformFor(view, summary, pick = {}) {
  if (!summary) return emptyStand(view, true);
  const stand =
    view === "muscles"
      ? muscleStand(summary, pick.muscle ?? null)
      : view === "execution"
        ? planStand(summary)
        : pick.target
          ? targetStand(pick.target)
          : liftStand(summary, pick.lift ?? null);
  return stand || emptyStand(view);
}

/**
 * The platform for one block: a stack of plates per week so far, as high as
 * the share of its planned sets you logged. Open a lift and its own gear
 * stands there instead, loaded to the latest top set.
 */
export function blockStand(block, liftKey = null) {
  if (!block?.run) return emptyStand("blocks", true);
  const lift = liftKey == null ? null : list(block.lifts).find((l) => l.key === liftKey);
  const top = list(lift?.weeks).reduce((last, w) => w.top ?? last, null);
  if (top) {
    const reps = top.reps != null ? Math.round(Number(top.reps)) : null;
    return {
      key: `block ${block.run.id} ${lift.key} ${top.weight} ${reps}`,
      lines: [boardName(lift.name), reps == null ? short(top.weight) : `${short(top.weight)} X ${reps}`],
      gear: gearFor(lift.name),
      weight: Number(top.weight),
      name: lift.name,
    };
  }
  const { currentWeek, weeksTotal } = block.run;
  const plan = list(block.weeks)
    .filter((w) => w.week <= currentWeek && w.plannedSets > 0)
    .slice(-MAX_STACKS)
    .map((w) => ({ done: Math.min(1, w.loggedSets / w.plannedSets), ok: w.loggedSets >= w.plannedSets }));
  return {
    key: `block ${block.run.id} ${JSON.stringify(plan)}`,
    lines: [`WEEK ${currentWeek}`, `OF ${weeksTotal}`],
    ...(plan.some((w) => w.done > 0) ? { plan } : {}),
  };
}

/** The summary's own name for a muscle tapped on the figure, or the figure's when the range has none of it. */
export function muscleNamed(summary, figure) {
  const row = list(summary?.perMuscle).find((m) => figureName(m.muscle) === figure);
  return row ? row.muscle : figure;
}
