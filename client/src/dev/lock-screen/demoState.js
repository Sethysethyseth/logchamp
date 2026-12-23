import {
  LOCK_CARD_TIMES,
  loadLabel,
  lockCard,
  lockCardSlots,
  logSlot,
  setLabel,
  tapLockCard,
  undoSlot,
} from "../../lib/lockScreenCard.js";
import { sampleWorkout } from "./sampleWorkouts.js";

/**
 * The demo's phone: the card's `ctx`, a pretend server and the switches.
 * Every action carries `at` (the real time it happened), so nothing here
 * reads a clock.
 */

export function simNow(clock, realMs) {
  return clock.simMs + (realMs - clock.realMs) * clock.rate;
}

export function startState(at) {
  const clock = { simMs: at, realMs: at, rate: 1 };
  return {
    kind: "block",
    ...freshWorkout("block", at),
    prefs: { weightUnit: "lbs", mirrorLast: true, restTimer: { enabled: true, seconds: 120 } },
    restLeft: "undo",
    clock,
    phone: "iphone",
    androidLook: "pinned",
    screen: "lock",
    palette: "champ",
    mode: "dark",
    signal: true,
    tokenOk: true,
    note: "Workout started, phone locked. Log it all from the card.",
  };
}

function freshWorkout(kind, simMs) {
  return {
    ...sampleWorkout(kind, simMs),
    restRun: null,
    pointer: null,
    lastLoggedSetId: null,
    lastActivityAtMs: simMs,
    filledRowIds: [],
    dismissed: false,
    queue: [],
    stalled: false,
    signedOut: false,
    lastId: 0,
    buzzes: 0,
    buzzedOff: false,
    peek: false,
  };
}

/** What the card is worked out from. */
export function cardCtx(state, nowMs) {
  const sets = state.queue.filter((job) => job.isSet).length;
  return {
    session: state.session,
    prefs: state.prefs,
    lastPerformance: state.lastPerformance,
    nowMs,
    restRun: state.restRun,
    pointer: state.pointer,
    lastLoggedSetId: state.lastLoggedSetId,
    lastActivityAtMs: state.lastActivityAtMs,
    filledRowIds: state.filledRowIds,
    restLeft: state.restLeft,
    dismissed: state.dismissed,
    signedOut: state.signedOut,
    queued: state.stalled ? { sets, changes: state.queue.length - sets } : null,
  };
}

/** Undoing a set that never left the phone just drops it from the queue. */
function enqueue(queue, request, id) {
  if (request.call === "deleteSet") {
    const mine = queue.filter((job) => job.setId === request.setId);
    if (mine.some((job) => job.request.call === "createSet")) {
      return queue.filter((job) => job.setId !== request.setId);
    }
  }
  const setId = request.setId ?? id;
  const isSet = request.call !== "deleteSet" && Boolean(request.body.reps || request.body.durationSec);
  return [...queue, { id, setId, request, isSet }];
}

function save(state, out, note) {
  const id = state.lastId + 1;
  return { ...state, ...out.next, lastId: id, queue: enqueue(state.queue, out.request, id), note };
}

const describe = (slot, set, unit) => `${slot.name}, ${setLabel(slot).toLowerCase()}, ${loadLabel(set, unit)}`;

function tapNote(id, state, card, out) {
  const unit = state.prefs.weightUnit;
  if (id === "log") return `${state.signal ? "Saved" : "Kept on the phone"}: ${describe(card.slot, out.request.body, unit)}.`;
  if (id === "undo") return "Set taken back. It is gone from the workout too.";
  if (id === "back" || id === "next") return "Only moves the card. Nothing is saved or changed.";
  if (id === "skip") return "Rest skipped.";
  if (id === "keep") return "Carry on. The 90 minute clock starts over.";
  return id === "plus" ? "15 seconds more rest." : "15 seconds less rest.";
}

export function reducer(state, action) {
  const nowMs = simNow(state.clock, action.at);
  const ctx = cardCtx(state, nowMs);
  const openApp = {
    ...state,
    screen: "app",
    peek: false,
    note: state.signedOut ? "Opened the app to sign in." : "Opened the app on this workout.",
  };
  switch (action.type) {
    case "openApp":
      return openApp;
    case "tap": {
      const card = lockCard(ctx);
      const out = tapLockCard(ctx, action.id, state.lastId + 1);
      if (!out) return state;
      if (out.open) return openApp;
      const note = tapNote(action.id, state, card, out);
      return out.request ? save(state, out, note) : { ...state, ...out.next, note };
    }
    case "appLog": {
      const slot = lockCardSlots(ctx).find((s) => s.key === action.key);
      if (!slot?.open) return state;
      const out = logSlot(ctx, slot, state.lastId + 1, action.edits);
      return save(state, out, `Logged in the app: ${describe(slot, out.request.body, state.prefs.weightUnit)}.`);
    }
    case "appUndo": {
      const slot = lockCardSlots(ctx).find((s) => s.key === action.key);
      return slot?.logged ? save(state, undoSlot(ctx, slot), "Set removed in the app.") : state;
    }
    case "send": {
      if (state.queue.length === 0) return state;
      if (!state.signal) return { ...state, stalled: true };
      if (!state.tokenOk) {
        return { ...state, stalled: true, signedOut: true, note: "The server refused the login. The set is kept on the phone." };
      }
      const queue = state.queue.slice(1);
      const note = state.stalled && queue.length === 0 ? "Everything is synced." : state.note;
      return { ...state, queue, stalled: state.stalled && queue.length > 0, note };
    }
    case "signal":
      return {
        ...state,
        signal: action.on,
        note: action.on ? "Signal is back. Waiting sets go out in order." : "No signal. Sets stay on the phone until it is back.",
      };
    case "token":
      return {
        ...state,
        tokenOk: action.on,
        signedOut: action.on ? false : state.signedOut,
        note: action.on ? "Signed in again." : "Login expired. The card finds out on the next save.",
      };
    case "buzz":
      return {
        ...state,
        buzzes: state.buzzes + 1,
        buzzedOff: state.screen === "off",
        note: "Buzz. Rest is over, and the card waits for you.",
      };
    case "finish":
      return {
        ...state,
        session: { ...state.session, completedAt: new Date(nowMs).toISOString() },
        restRun: null,
        screen: "lock",
        note: "Workout finished. The summary clears itself after 15 minutes.",
      };
    case "discard":
      return { ...state, session: null, restRun: null, queue: [], stalled: false, note: "Discarded. The card is gone at once." };
    case "dismiss":
      return { ...state, dismissed: true, note: "Swiped away for this workout. Nothing is lost; the app can bring it back." };
    case "restore":
      return { ...state, dismissed: false, lastActivityAtMs: nowMs, note: "The card is back on the lock screen." };
    case "speed":
      return { ...state, clock: { simMs: nowMs, realMs: action.at, rate: action.rate } };
    case "jump": {
      const left = state.restRun ? state.restRun.startedAtMs + state.restRun.durationMs - nowMs : 0;
      const by = action.by === "restEnd" ? Math.max(0, left - 5000) : action.by;
      return { ...state, clock: { ...state.clock, simMs: nowMs + by, realMs: action.at }, note: "Clock moved forward." };
    }
    case "pref":
      return { ...state, prefs: { ...state.prefs, ...action.prefs } };
    case "start":
      return {
        ...state,
        kind: action.kind,
        ...freshWorkout(action.kind, nowMs),
        signal: true,
        tokenOk: true,
        screen: "lock",
        note: "Workout started, phone locked. Log it all from the card.",
      };
    case "set":
      return { ...state, ...action.values };
    default:
      return state;
  }
}

export const JUMPS = [
  { label: "Rest: 5 s left", by: "restEnd" },
  { label: "+15 min", by: LOCK_CARD_TIMES.summaryMs },
  { label: "+90 min", by: LOCK_CARD_TIMES.idleAskMs },
  { label: "+3 h", by: LOCK_CARD_TIMES.idleCloseMs },
];
