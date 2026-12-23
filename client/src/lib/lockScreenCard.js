/**
 * The lock screen workout card, as data. Pure: no React, no DOM, no storage,
 * no network. Design: docs/specs/lock-screen-card.md.
 *
 * `lockCard(ctx)` says what the card shows right now. `tapLockCard(ctx, id)`
 * says what a button does: the request to send (shaped for `sessionApi`) and
 * the card's next state. Whoever hosts the card (the demo today, a native
 * shell later) keeps `ctx`, sends the request and draws the result.
 *
 * ctx:
 *   session          GET /sessions/:id, plus sets still waiting to sync
 *   prefs            { weightUnit, mirrorLast, restTimer: { enabled, seconds } }
 *   lastPerformance  GET /sessions/:id/last-performance ({ exercises }), or null
 *   nowMs            the clock; everything is worked out from timestamps
 *   restRun          { startedAtMs, durationMs, exerciseName } | null
 *   pointer          null, or where Back / Next / Undo left the card
 *   lastLoggedSetId  the set Undo takes back; without it, the highest `order`
 *   lastActivityAtMs last log / skip / keep going; without it, session start
 *   filledRowIds     rows that existed blank and the card only filled in
 *   hiddenPlanned    (seId, side) => plan indexes the lifter removed on this
 *                    device (hiddenPlannedRows.js keeps them in localStorage)
 *   queued           saves waiting on the phone: { sets, changes }
 *   signedOut        the server refused the token
 *   dismissed        swiped away for this workout
 *   restLeft         "undo" | "minus": the left button while resting
 */
import {
  fillDraftFromPlanExceptEffort,
  planSetWithLastTimeWeight,
} from "../components/blocks/log/ghostPlaceholders.js";
import { nextLoggableSlotIndex } from "../components/blocks/log/nextLoggableSlot.js";
import { parseSeconds } from "../components/blocks/log/parseSeconds.js";
import { derivePerSideMode } from "../components/blocks/log/perSideMode.js";
import {
  isTimedPlanExercise,
  isTimedPlanSet,
  planSetAt,
} from "../components/blocks/log/planHelpers.js";
import { parseLeadSide } from "../components/blocks/log/splitPlanNotes.js";
import { buildCanonicalQuickSlots } from "./quickSetSlots.js";
import { formatRest, remainingMs, restDurationFor } from "./restTimer.js";
import { sessionDisplayTitle } from "./sessionDisplay.js";
import { sessionExerciseNameForInput } from "./sessionExerciseName.js";
import { formatTonnage, sessionTonnage } from "./sessionFacts.js";
import { formatWeight } from "./weightDisplay.js";

const MIN = 60_000;

/** Proposals from the spec, plus how long a button that just changed ignores taps. */
export const LOCK_CARD_TIMES = {
  idleAskMs: 90 * MIN,
  idleCloseMs: 180 * MIN,
  summaryMs: 15 * MIN,
  nudgeMs: 15_000,
  settleMs: 700,
};

const text = (v) => (v == null ? "" : String(v)).trim();
const byOrder = (a, b) => a.order - b.order;
const ms = (v) => new Date(v ?? NaN).getTime();

export function isBlockDay(session) {
  return Boolean(session?.blockContext);
}

/**
 * The rule of the session on the card. Quick log: weight AND reps, or
 * seconds. Block day: reps, or seconds.
 */
export function setCountsAsLogged(set, session) {
  if (!set) return false;
  if (text(set.durationSec) !== "") return true;
  if (text(set.reps) === "") return false;
  return isBlockDay(session) || text(set.weight) !== "";
}

/* ------------------------------------------------------------------ slots */

function lastTimeRows(sets, side) {
  const list = Array.isArray(sets) ? sets : [];
  if (side == null) return list;
  const sided = list.filter((s) => s.side === side);
  if (sided.length > 0) return sided;
  return list.some((s) => s.side === "L" || s.side === "R") ? [] : list;
}

/** A last-time set as something to copy; null when it holds no numbers. */
function numbersFrom(set) {
  if (!set) return null;
  const out = {};
  for (const key of ["weight", "reps", "durationSec"]) {
    if (text(set[key]) !== "") out[key] = set[key];
  }
  return Object.keys(out).length > 0 ? out : null;
}

const isTimedNumbers = (n) => n != null && n.durationSec != null && n.reps == null;

function rowDraft(set) {
  const keep = (v) => (v == null ? "" : String(v));
  return {
    weight: keep(set?.weight),
    reps: keep(set?.reps),
    durationSec: keep(set?.durationSec),
    rpe: keep(set?.rpe),
    rir: keep(set?.rir),
    notes: keep(set?.notes),
  };
}

function makeSlot(se, side, index, set, session, rest) {
  return {
    key: `${se.id}:${side ?? "-"}:${index}`,
    seId: se.id,
    side,
    index,
    set: set ?? null,
    logged: setCountsAsLogged(set, session),
    extra: false,
    ...rest,
  };
}

/** Quick workout or template: saved rows, then last time's rows when Repeat last is on. */
function quickExerciseSlots(se, sets, session, lastSets) {
  const perSide = derivePerSideMode(null, se.exerciseName ?? "", sets);
  const plainGhostIndexes = lastSets
    .map((s, i) => (numbersFrom(s) ? i : -1))
    .filter((i) => i >= 0);
  const sideGhostPairs = Math.max(
    lastTimeRows(lastSets, "L").length,
    lastTimeRows(lastSets, "R").length
  );
  const { rows } = buildCanonicalQuickSlots({
    seId: se.id,
    sortedSets: sets,
    perSideMode: perSide,
    plainGhostIndexes,
    sideGhostPairs,
  });
  const ghosts = perSide ? sideGhostPairs : plainGhostIndexes.length;
  const byId = new Map(sets.map((s) => [s.id, s]));
  const saved = (slot) => (slot.setId == null ? null : byId.get(slot.setId) ?? null);
  const slots = rows.flatMap((row, i) =>
    (row.type === "pair" ? row.sides : [row])
      .filter((slot) => ghosts > 0 || slot.setId != null)
      .map((slot) =>
        makeSlot(se, slot.side, i, saved(slot), session, { ghostIndex: slot.ghostIndex ?? i })
      )
  );
  const unlogged = slots.some((s) => !s.logged);
  const total = ghosts > 0 || (unlogged && rows.length > 1) ? rows.length : null;
  if (!unlogged && ghosts === 0) {
    // Nothing says how many sets there will be: always offer one more.
    const lefts = slots.filter((s) => s.side === "L").length;
    const rights = slots.filter((s) => s.side === "R").length;
    const side = !perSide ? null : lefts > rights ? "R" : "L";
    const index = !perSide ? slots.length : side === "R" ? rights : lefts;
    slots.push(makeSlot(se, side, index, null, session, { ghostIndex: index, extra: slots.length > 0 }));
  }
  return { slots, total };
}

/** One planned grid: planned rows first, saved sets bind to them in order, extras after. */
function plannedRows(plan, sets, hidden) {
  const count = Array.isArray(plan?.sets) ? plan.sets.length : 0;
  const planIndexes = [];
  for (let i = 0; i < count; i += 1) if (!hidden.includes(i)) planIndexes.push(i);
  if (count === 0) planIndexes.push(0);
  const rows = planIndexes.map((planIndex, i) => ({ planIndex, set: sets[i] ?? null }));
  for (const set of sets.slice(planIndexes.length)) {
    rows.push({ planIndex: Math.max(0, count - 1), set });
  }
  return rows;
}

function blockExerciseSlots(se, sets, session, hiddenPlanned) {
  const plan = se.plan != null && typeof se.plan === "object" ? se.plan : null;
  const perSide = derivePerSideMode(plan?.perSide ?? null, se.exerciseName ?? "", sets);
  const lead = parseLeadSide(plan?.notes ?? se.notes);
  const sides = !perSide ? [null] : lead === "R" ? ["R", "L"] : ["L", "R"];
  const grids = sides.map((side) =>
    plannedRows(
      plan,
      side == null ? sets : sets.filter((s) => s.side === side),
      hiddenPlanned?.(se.id, side) ?? []
    )
  );
  const total = Math.max(...grids.map((g) => g.length));
  const slots = [];
  // The app lists all lefts then all rights. One card shows one set at a
  // time, so it goes left, right, left, right - the way the sets are done.
  for (let i = 0; i < total; i += 1) {
    sides.forEach((side, g) => {
      const row = grids[g][i];
      if (row) slots.push(makeSlot(se, side, i, row.set, session, { planIndex: row.planIndex }));
    });
  }
  return { slots, total: plan ? total : null };
}

/** What Log would save for this slot, or `ready: false` when only the app can fill it in. */
function slotLoad(slot, exercise, session) {
  const { se, slots, lastSets } = exercise;
  const last = lastTimeRows(lastSets, slot.side)[slot.ghostIndex ?? slot.index] ?? null;
  const loggedToday = slots.filter((s) => s.logged && s.key !== slot.key).map((s) => s.set).sort(byOrder);
  const sameSide = loggedToday.filter((s) => (s.side ?? null) === slot.side);
  const previous = (sameSide.length > 0 ? sameSide : loggedToday).at(-1) ?? null;

  if (!isBlockDay(session)) {
    const source = numbersFrom(last) ?? numbersFrom(previous);
    const timed = isTimedNumbers(source);
    const draft = fillDraftFromPlanExceptEffort(rowDraft(slot.set), source, timed);
    const ready = setCountsAsLogged(asSet(draft), session);
    return { draft, timed, ready };
  }

  const planSet = se.plan ? planSetAt(se.plan, slot.planIndex) : null;
  const timed = se.plan != null && (isTimedPlanSet(se.plan, slot.planIndex) || isTimedPlanExercise(se.plan));
  const filled = planSetWithLastTimeWeight(planSetWithLastTimeWeight(planSet, last), previous);
  const draft = fillDraftFromPlanExceptEffort(rowDraft(slot.set), filled, timed);
  // Reps with no weight only counts as ready when the lifter did this lift
  // that way before (pull-ups). Otherwise the weight is simply not known.
  const unloaded = [previous, last].some((s) => text(s?.reps) !== "" && text(s?.weight) === "");
  const ready = setCountsAsLogged(asSet(draft), session) && (timed || text(draft.weight) !== "" || unloaded);
  return { draft, timed, ready };
}

function asSet(draft) {
  return { ...draft, durationSec: parseSeconds(draft.durationSec) };
}

/**
 * Every set row of the workout in the order the card walks them. `open` marks
 * the one row per exercise (and side) that can be logged next: sets fill
 * planned rows in order, so a later row cannot be logged first.
 */
export function lockCardSlots({ session, prefs, lastPerformance, hiddenPlanned }) {
  const exercises = [...(session?.sessionExercises ?? [])].sort(byOrder);
  const lastById = new Map(
    (lastPerformance?.exercises ?? []).map((row) => [row.sessionExerciseId, row.sets ?? []])
  );
  const block = isBlockDay(session);
  return exercises.flatMap((se, exerciseIndex) => {
    const sets = (session.sets ?? []).filter((s) => s.sessionExerciseId === se.id).sort(byOrder);
    const lastSets = block || prefs?.mirrorLast ? lastById.get(se.id) ?? [] : [];
    const { slots, total } = block
      ? blockExerciseSlots(se, sets, session, hiddenPlanned)
      : quickExerciseSlots(se, sets, session, lastSets);
    const openKeys = new Set();
    for (const side of [null, "L", "R"]) {
      const grid = slots.filter((s) => s.side === side);
      const next = block
        ? nextLoggableSlotIndex(grid.map((s) => ({ isDraft: !s.set, set: s.set })))
        : grid.findIndex((s) => !s.logged);
      if (next >= 0) openKeys.add(grid[next].key);
    }
    const exercise = { se, slots, lastSets };
    const name = sessionExerciseNameForInput(se.exerciseName).trim() || "Exercise";
    return slots.map((slot) => ({
      ...slot,
      exerciseIndex,
      name,
      total,
      planRestSec: block ? se.plan?.restSec ?? null : null,
      open: openKeys.has(slot.key),
      load: slotLoad(slot, exercise, session),
    }));
  });
}

/* --------------------------------------------------------------- requests */

function nextSetOrder(session) {
  return (session?.sets ?? []).reduce((max, s) => Math.max(max, s.order), 0) + 1;
}

/**
 * The save for one row: a new set, or a blank row filled in. `edits` are
 * numbers typed in the app; without them it saves what the card shows.
 */
export function logRequest(session, slot, edits = null) {
  const draft = { ...slot.load.draft, ...edits };
  const seconds = parseSeconds(draft.durationSec);
  const number = (v) => (text(v) === "" ? "" : Number(text(v)));
  if (slot.set) {
    const body = { order: Number(slot.set.order) };
    if (slot.load.timed) body.durationSec = seconds ?? "";
    body.reps = slot.load.timed ? "" : number(draft.reps);
    body.weight = number(draft.weight);
    body.rpe = number(draft.rpe);
    body.rir = number(draft.rir);
    body.notes = draft.notes;
    return { call: "updateSet", setId: slot.set.id, body };
  }
  const body = { sessionExerciseId: slot.seId, order: nextSetOrder(session) };
  if (seconds != null) body.durationSec = seconds;
  else if (text(draft.reps) !== "") body.reps = number(draft.reps);
  if (text(draft.weight) !== "") body.weight = number(draft.weight);
  if (slot.side) body.side = slot.side;
  return { call: "createSet", sessionId: session.id, body };
}

/**
 * Take a logged set back. The last row of its exercise is deleted. A row in
 * the middle, or one that was there before, only loses its reps or seconds:
 * deleting it would slide every later set up a row.
 */
export function undoRequest(slots, slot, { filledRowIds = [] } = {}) {
  const later = slots.some(
    (s) => s.seId === slot.seId && s.side === slot.side && s.set && s.index > slot.index
  );
  if (!later && !filledRowIds.includes(slot.set.id)) {
    return { call: "deleteSet", setId: slot.set.id };
  }
  return {
    call: "updateSet",
    setId: slot.set.id,
    body: { order: Number(slot.set.order), reps: "", durationSec: "" },
  };
}

/** The session after a request, before the server answers. `newId` names a created set. */
export function applyRequest(session, request, newId) {
  const clean = (v) => (v === "" || v === undefined ? null : v);
  const sets = session.sets ?? [];
  if (request.call === "deleteSet") {
    return { ...session, sets: sets.filter((s) => s.id !== request.setId) };
  }
  if (request.call === "updateSet") {
    const patch = Object.fromEntries(Object.entries(request.body).map(([k, v]) => [k, clean(v)]));
    return { ...session, sets: sets.map((s) => (s.id === request.setId ? { ...s, ...patch } : s)) };
  }
  const blank = { weight: null, reps: null, durationSec: null, rpe: null, rir: null, notes: null, side: null };
  return { ...session, sets: [...sets, { id: newId, ...blank, ...request.body }] };
}

/* ------------------------------------------------------- where the card is */

function lastLoggedSlot(slots, lastLoggedSetId) {
  const logged = slots.filter((s) => s.logged);
  return (
    logged.find((s) => s.set.id === lastLoggedSetId) ??
    logged.reduce((best, s) => (best && best.set.order > s.set.order ? best : s), null)
  );
}

/**
 * The next set to do, starting from the last one logged: the rest of that
 * exercise, then the exercises after it, then anything skipped earlier.
 */
function nextOpenSlot(slots, from) {
  const open = slots.filter((s) => s.open);
  if (!from) return open[0] ?? null;
  const at = slots.indexOf(from);
  const mine = open.filter((s) => s.seId === from.seId);
  const after = (s) => slots.indexOf(s) > at;
  return (
    mine.find(after) ??
    mine[0] ??
    open.find((s) => after(s) && !s.extra) ??
    open.find((s) => !s.extra) ??
    null
  );
}

function pointTo(slot) {
  return slot ? { key: slot.key, logged: slot.logged } : null;
}

/** The row the card is on. A pointer is dropped once its row changed under it. */
function currentSlot(slots, ctx) {
  const held = ctx.pointer && slots.find((s) => s.key === ctx.pointer.key);
  if (held && held.logged === ctx.pointer.logged && (held.logged || held.open)) return held;
  return nextOpenSlot(slots, lastLoggedSlot(slots, ctx.lastLoggedSetId));
}

/* ------------------------------------------------------------------- copy */

export function elapsedLabel(fromMs, toMs) {
  const mins = Math.max(0, Math.floor((toMs - fromMs) / MIN));
  if (!Number.isFinite(mins)) return "";
  if (mins < 60) return `${mins} min`;
  return mins % 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${Math.floor(mins / 60)} h`;
}

function secondsLabel(sec) {
  return sec < 60 ? `${sec} sec` : `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** "185 lbs × 8", "8 reps", "45 sec", "25 lbs × 45 sec". */
export function loadLabel(set, unit) {
  const weight = text(set?.weight) === "" ? "" : formatWeight(set.weight, unit);
  const seconds = parseSeconds(set?.durationSec);
  if (seconds != null) return weight ? `${weight} × ${secondsLabel(seconds)}` : secondsLabel(seconds);
  const reps = text(set?.reps);
  if (reps === "") return weight;
  if (weight) return `${weight} × ${reps}`;
  return reps === "1" ? "1 rep" : `${reps} reps`;
}

export function setLabel(slot) {
  const side = slot.side === "L" ? " Left" : slot.side === "R" ? " Right" : "";
  return `Set ${slot.index + 1}${slot.total ? ` of ${slot.total}` : ""}${side}`;
}

function setLine(slot, unit) {
  const load = loadLabel(slot.logged ? slot.set : slot.load.draft, unit);
  if (slot.logged || slot.load.ready) return `${setLabel(slot)} · ${load}`;
  return `${setLabel(slot)} · ${load ? `${load}, no weight yet` : "no numbers yet"}`;
}

export function queuedLabel(queued) {
  const sets = queued?.sets ?? 0;
  const changes = queued?.changes ?? 0;
  if (changes > 0) return `${sets + changes} change${sets + changes === 1 ? "" : "s"} waiting to sync`;
  return sets > 0 ? `${sets} set${sets === 1 ? "" : "s"} waiting to sync` : "";
}

/* ------------------------------------------------------------------- card */

/** `key` changes when a button starts to mean something else; hosts ignore taps briefly then. */
const BUTTONS = {
  back: { label: "Back" },
  next: { label: "Next" },
  undo: { label: "Undo" },
  minus: { label: "-15s", say: "15 seconds less rest" },
  plus: { label: "+15s", say: "15 seconds more rest" },
  skip: { label: "Skip", say: "Skip rest" },
  keep: { label: "Keep going", primary: true },
  log: { label: "Log set", primary: true },
  open: { label: "Open app" },
};
const button = (id, extra) => ({ id, key: id, ...BUTTONS[id], ...extra });

/** What the lock screen shows, or `{ visible: false, reason }`. */
export function lockCard(ctx) {
  const { session, prefs, nowMs } = ctx;
  const gone = (reason) => ({ visible: false, reason });
  if (!session) return gone("no workout");
  if (ctx.dismissed) return gone("swiped away");

  const unit = prefs?.weightUnit ?? "lbs";
  const startedMs = ms(session.startedAt ?? session.performedAt);
  const top = sessionDisplayTitle(session);
  const waiting = queuedLabel(ctx.queued);
  const base = {
    visible: true,
    top,
    waiting,
    elapsed: elapsedLabel(startedMs, nowMs),
    clock: "",
    segments: [],
    rest: null,
    slot: null,
    /** What Log would send for the set on the card, or null. */
    request: null,
    buttons: [],
  };

  if (session.completedAt) {
    const doneMs = ms(session.completedAt);
    if (nowMs - doneMs >= LOCK_CARD_TIMES.summaryMs) return gone("summary cleared");
    const sets = (session.sets ?? []).filter((s) => setCountsAsLogged(s, session)).length;
    const facts = [
      `${sets} set${sets === 1 ? "" : "s"}`,
      elapsedLabel(startedMs, doneMs),
      formatTonnage(sessionTonnage(session), unit),
    ];
    return {
      ...base,
      state: "finished",
      title: "Workout saved",
      line: facts.filter(Boolean).join(" · "),
      elapsed: "",
      chip: "Saved",
      segments: ["done"],
      buttons: [button("open", { label: "See summary", primary: true })],
    };
  }

  const activeMs = Number(ctx.lastActivityAtMs ?? startedMs);
  const idleMs = nowMs - activeMs;
  if (idleMs >= LOCK_CARD_TIMES.idleCloseMs) return gone("idle");

  if (ctx.signedOut) {
    return {
      ...base,
      state: "signedOut",
      title: "Signed out",
      line: waiting ? "Your sets are safe on this phone" : "Sign in to keep logging",
      chip: "Sign in",
      buttons: [button("open", { label: "Open to sign in", primary: true })],
    };
  }

  const slots = lockCardSlots(ctx);
  if (slots.length === 0) {
    return {
      ...base,
      state: "empty",
      title: "No exercises yet",
      line: "Add one in the app",
      chip: "Start",
      buttons: [button("open", { label: "Open to add one", primary: true })],
    };
  }

  const slot = currentSlot(slots, ctx);
  const undoable = lastLoggedSlot(slots, ctx.lastLoggedSetId) != null;

  if (idleMs >= LOCK_CARD_TIMES.idleAskMs) {
    return {
      ...base,
      state: "idle",
      slot,
      title: "Still training?",
      line: `${undoable ? "Last set" : "Started"} ${elapsedLabel(activeMs, nowMs)} ago`,
      chip: "Paused",
      buttons: [button("keep"), button("open")],
    };
  }

  if (!slot) {
    const sets = slots.filter((s) => s.logged).length;
    return {
      ...base,
      state: "allLogged",
      title: "All sets logged",
      line: `${sets} set${sets === 1 ? "" : "s"} · finish in the app`,
      chip: "Done",
      segments: ["done"],
      buttons: [button("undo"), button("open", { label: "Open to finish", primary: true })],
    };
  }

  const segments = slots
    .filter((s) => s.seId === slot.seId)
    .map((s) => (s.key === slot.key ? (s.logged ? "doneHere" : "here") : s.logged ? "done" : "todo"));
  const request = !slot.logged && slot.load.ready ? logRequest(session, slot) : null;
  const shown = { ...base, slot, request, title: slot.name, line: setLine(slot, unit), segments };

  const run = ctx.restRun;
  const leftMs = run ? remainingMs(run.startedAtMs, run.durationMs, nowMs) : 0;
  if (leftMs > 0) {
    const line = shown.line;
    return {
      ...shown,
      state: "resting",
      line: `Next: ${line[0].toLowerCase()}${line.slice(1)}`,
      clock: formatRest(leftMs),
      chip: formatRest(leftMs),
      rest: { startedAtMs: run.startedAtMs, durationMs: run.durationMs },
      buttons: [
        ctx.restLeft === "minus" ? button("minus") : button("undo", { disabled: !undoable }),
        button("plus"),
        button("skip"),
      ],
    };
  }

  const stops = slots.filter((s) => s.logged || s.open);
  const at = stops.findIndex((s) => s.key === slot.key);
  const main = slot.logged
    ? button("undo", { key: `undo ${slot.key}` })
    : slot.load.ready
      ? button("log", { key: `log ${slot.key}` })
      : button("open", { label: "Open to log", primary: true });
  return {
    ...shown,
    state: run ? "restOver" : "lifting",
    line: slot.logged ? `Logged · ${shown.line}` : shown.line,
    clock: run ? "Go" : "",
    chip: run ? "Go" : `${setLabel(slot).replace(/ of /, "/").replace(/ (Left|Right)$/, "")}`,
    buttons: [
      button("back", { disabled: at <= 0 }),
      main,
      button("next", { disabled: at >= stops.length - 1 }),
    ],
  };
}

/* ------------------------------------------------------------------- taps */

/** Add or take rest from what is left, in wall-clock time. */
export function nudgeRest(run, deltaMs, nowMs) {
  const left = Math.max(0, remainingMs(run.startedAtMs, run.durationMs, nowMs) + deltaMs);
  return { ...run, durationMs: nowMs - run.startedAtMs + left };
}

/** Rest after logging `slot`: none between the two sides of one set, or once all sets are in. */
function restAfter(slots, slot, next, prefs, nowMs) {
  if (!next || !prefs?.restTimer?.enabled) return null;
  if (slot.side && next.seId === slot.seId && next.index === slot.index && next.side !== slot.side) {
    return null;
  }
  const seconds = restDurationFor({ planRestSec: slot.planRestSec, prefSeconds: prefs.restTimer.seconds });
  return { startedAtMs: nowMs, durationMs: seconds * 1000, exerciseName: slot.name };
}

/**
 * Log one row, from the card or the app.
 * @returns {{ request: object, next: object }} `next` is what changed in ctx
 */
export function logSlot(ctx, slot, newId, edits = null) {
  const request = logRequest(ctx.session, slot, edits);
  const session = applyRequest(ctx.session, request, newId);
  const slots = lockCardSlots({ ...ctx, session });
  const setId = slot.set?.id ?? newId;
  const logged = slots.find((s) => s.set?.id === setId);
  const upNext = nextOpenSlot(slots, logged);
  return {
    request,
    next: {
      session,
      restRun: restAfter(slots, logged, upNext, ctx.prefs, ctx.nowMs),
      pointer: null,
      lastLoggedSetId: setId,
      lastActivityAtMs: ctx.nowMs,
      filledRowIds: slot.set ? [...(ctx.filledRowIds ?? []), slot.set.id] : ctx.filledRowIds ?? [],
    },
  };
}

/** Take a set back, from the card or the app, and point the card at its row. */
export function undoSlot(ctx, slot) {
  const request = undoRequest(lockCardSlots(ctx), slot, ctx);
  const session = applyRequest(ctx.session, request);
  const slots = lockCardSlots({ ...ctx, session });
  const open = slots.find((s) => s.open && s.seId === slot.seId && s.side === slot.side);
  return {
    request,
    next: {
      session,
      restRun: null,
      pointer: pointTo(open),
      lastLoggedSetId: null,
      lastActivityAtMs: ctx.nowMs,
      filledRowIds: (ctx.filledRowIds ?? []).filter((id) => id !== slot.set.id),
    },
  };
}

/**
 * What a button on the card does.
 * @returns {{ request?: object, next?: object, open?: boolean } | null}
 *   null when that button is not on the card or cannot be pressed
 */
export function tapLockCard(ctx, id, newId) {
  const card = lockCard(ctx);
  const pressed = card.visible && card.buttons.find((b) => b.id === id);
  if (!pressed || pressed.disabled) return null;
  if (id === "open") return { open: true };
  if (id === "log") return logSlot(ctx, card.slot, newId);

  const { nowMs } = ctx;
  const slots = lockCardSlots(ctx);
  if (id === "undo") {
    const slot = card.slot?.logged ? card.slot : lastLoggedSlot(slots, ctx.lastLoggedSetId);
    return undoSlot(ctx, slot);
  }
  const active = (next) => ({ next: { lastActivityAtMs: nowMs, ...next } });
  if (id === "keep") return active({ restRun: null });
  if (id === "skip") return active({ restRun: null });
  if (id === "plus") return active({ restRun: nudgeRest(ctx.restRun, LOCK_CARD_TIMES.nudgeMs, nowMs) });
  if (id === "minus") return active({ restRun: nudgeRest(ctx.restRun, -LOCK_CARD_TIMES.nudgeMs, nowMs) });

  const stops = slots.filter((s) => s.logged || s.open);
  const at = stops.findIndex((s) => s.key === card.slot.key);
  return active({ restRun: null, pointer: pointTo(stops[at + (id === "back" ? -1 : 1)]) });
}
