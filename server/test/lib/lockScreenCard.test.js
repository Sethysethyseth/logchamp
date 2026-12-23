const fs = require("fs");
const path = require("path");

/* The client files are ES modules. This runs the real ones here, imports and
   all, so the card is tested with the app's own helpers. */
const loaded = new Map();
function load(file) {
  if (!loaded.has(file)) {
    const src = fs.readFileSync(file, "utf8");
    const names = [...src.matchAll(/^export (?:function|const) (\w+)/gm)].map((m) => m[1]);
    const body = src
      .replace(/^import \{([^}]*)\} from "([^"]+)";/gm, (_, what, from) =>
        `const {${what.replace(/ as /g, ": ")}} = load(${JSON.stringify(path.join(path.dirname(file), from))});`
      )
      .replace(/^export /gm, "");
    loaded.set(file, new Function("load", `${body}\nreturn { ${names.join(", ")} };`)(load));
  }
  return loaded.get(file);
}
const { applyRequest, lockCard, lockCardSlots, logSlot, tapLockCard, undoSlot, LOCK_CARD_TIMES } = load(
  path.join(__dirname, "../../../client/src/lib/lockScreenCard.js")
);

const START = Date.parse("2026-12-23T18:00:00Z");
const MIN = 60000;
const at = (min) => START + min * MIN;
const times = (n, set) => Array.from({ length: n }, () => ({ ...set }));

function blockDay(exercises, last = []) {
  return {
    session: {
      id: 9,
      startedAt: new Date(START).toISOString(),
      blockContext: { weekOrder: 3, dayName: "Upper A", blockName: "Winter Strength" },
      sessionExercises: exercises.map(([exerciseName, plan], i) => ({ id: i + 1, order: i + 1, exerciseName, plan })),
      sets: [],
    },
    lastPerformance: { exercises: last.map((sets, i) => ({ sessionExerciseId: i + 1, sets })) },
    prefs: { weightUnit: "lbs", mirrorLast: false, restTimer: { enabled: true, seconds: 120 } },
    nowMs: at(1),
  };
}
function quick(names, last = [], prefs = {}) {
  const ctx = blockDay(names.map((n) => [n, undefined]), last);
  ctx.session = { ...ctx.session, blockContext: null, name: "Leg day" };
  ctx.prefs = { ...ctx.prefs, mirrorLast: last.length > 0, ...prefs };
  return ctx;
}
/* A host: applies what a tap returns, the way the demo does. */
let ids = 100;
const tap = (ctx, id) => {
  const out = tapLockCard(ctx, id, (ids += 1));
  return out?.next ? { ...ctx, ...out.next } : ctx;
};
const tapAll = (ctx, text) => text.split(" ").reduce(tap, ctx);
const request = (ctx, id) => tapLockCard(ctx, id, 1)?.request ?? null;
const labels = (ctx) => lockCard(ctx).buttons.map((b) => b.label);
const saved = (ctx, rows) => ({
  ...ctx,
  session: { ...ctx.session, sets: rows.map((r, i) => ({ id: i + 1, order: i + 1, sessionExerciseId: 1, ...r })) },
});

const BENCH = ["Bench Press", { restSec: 150, sets: times(3, { reps: 8 }) }];
const benchLast = [{ weight: 185, reps: 9, rir: 2 }, { weight: 185, reps: 8 }, { weight: 180, reps: 8 }];

describe("what the card shows and what Log saves", () => {
  test("block day: plan reps with last time's weight, even with Repeat last off", () => {
    const ctx = blockDay([BENCH], [benchLast]);
    expect(lockCard(ctx)).toMatchObject({
      state: "lifting",
      top: "W3 · Upper A",
      title: "Bench Press",
      line: "Set 1 of 3 · 185 lbs × 8",
      segments: ["here", "todo", "todo"],
      elapsed: "1 min",
    });
    // Effort is never filled in, and reps are the plan's, not last time's 9.
    expect(request(ctx, "log")).toEqual({
      call: "createSet",
      sessionId: 9,
      body: { sessionExerciseId: 1, order: 1, reps: 8, weight: 185 },
    });
  });

  test("a planned weight beats last time's", () => {
    const ctx = blockDay([["Curl", { sets: [{ reps: 12, weight: 25 }] }]], [[{ weight: 30, reps: 12 }]]);
    expect(lockCard(ctx).line).toBe("Set 1 of 1 · 25 lbs × 12");
  });

  test("block day with no known weight opens the app, then follows the set done today", () => {
    const ctx = blockDay([BENCH]);
    expect(lockCard(ctx).line).toBe("Set 1 of 3 · 8 reps, no weight yet");
    expect(labels(ctx)).toEqual(["Back", "Open to log", "Next"]);
    const [slot] = lockCardSlots(ctx);
    const typed = { ...ctx, ...logSlot(ctx, slot, 50, { weight: "165", reps: "8" }).next, restRun: null };
    expect(lockCard(typed).line).toBe("Set 2 of 3 · 165 lbs × 8");
  });

  test("pull-ups done without weight last time log reps alone", () => {
    const ctx = blockDay([["Pull-Up", { sets: times(3, { reps: 8 }) }]], [times(3, { reps: 7, weight: null })]);
    expect(lockCard(ctx).line).toBe("Set 1 of 3 · 8 reps");
    expect(request(ctx, "log").body).toEqual({ sessionExerciseId: 1, order: 1, reps: 8 });
  });

  test("timed sets save seconds, no reps", () => {
    const ctx = blockDay([["Plank", { sets: [{ durationSec: 45 }, { durationSec: 90 }] }]]);
    expect(lockCard(ctx).line).toBe("Set 1 of 2 · 45 sec");
    expect(request(ctx, "log").body).toEqual({ sessionExerciseId: 1, order: 1, durationSec: 45 });
    expect(lockCard({ ...tap(ctx, "log"), restRun: null }).line).toBe("Set 2 of 2 · 1:30");
  });

  test("quick workout, Repeat last on: last time's sets are the plan", () => {
    const ctx = quick(["Squat"], [[{ weight: 225, reps: 5 }, { weight: 235, reps: 3 }]]);
    expect(lockCard(ctx).line).toBe("Set 1 of 2 · 225 lbs × 5");
    expect(lockCard({ ...tap(ctx, "log"), restRun: null }).line).toBe("Set 2 of 2 · 235 lbs × 3");
  });

  test("quick workout, Repeat last off: no total, follows the previous set today", () => {
    const ctx = quick(["Squat"], [[{ weight: 225, reps: 5 }]], { mirrorLast: false });
    expect(lockCard(ctx)).toMatchObject({ line: "Set 1 · no numbers yet", chip: "Set 1" });
    const two = saved(ctx, [{ weight: 205, reps: 5 }, { weight: 215, reps: 5, rir: 1 }]);
    expect(lockCard(two).line).toBe("Set 3 · 215 lbs × 5");
    expect(request(two, "log").body).toEqual({ sessionExerciseId: 1, order: 3, reps: 5, weight: 215 });
  });

  test("a blank row the app already made is filled in, not doubled", () => {
    const ctx = saved(quick(["Squat"]), [{ weight: 205, reps: 5 }, { weight: 205, rir: 2 }]);
    expect(lockCard(ctx).line).toBe("Set 2 of 2 · 205 lbs × 5");
    expect(request(ctx, "log")).toEqual({
      call: "updateSet",
      setId: 2,
      body: { order: 2, reps: 5, weight: 205, rpe: "", rir: 2, notes: "" },
    });
  });

  test("the two logged rules: weight with no reps, reps with no weight", () => {
    const repsOnly = [{ reps: 8 }];
    expect(lockCard(saved(blockDay([BENCH], [benchLast]), repsOnly)).segments).toEqual(["done", "here", "todo"]);
    expect(lockCard(saved(quick(["Squat"]), repsOnly)).line).toContain("Set 1");
  });

  test("an exercise with no name, and a workout with no exercises", () => {
    expect(lockCard(quick(["\u2060"])).title).toBe("Exercise");
    expect(lockCard(quick([]))).toMatchObject({ state: "empty", title: "No exercises yet" });
  });
});

describe("left and right", () => {
  const row = (notes) => [
    ["Single-Arm Row", { restSec: 90, notes, sets: times(2, { reps: 10 }) }],
    ["Plank", { sets: [{ durationSec: 45 }] }],
  ];
  const last = [["L", "R"].flatMap((side) => times(2, { side, weight: 70, reps: 10 }))];

  test("goes left, right, left, right and rests after each pair", () => {
    let ctx = blockDay(row(), last);
    expect(lockCard(ctx).line).toBe("Set 1 of 2 Left · 70 lbs × 10");
    expect(request(ctx, "log").body.side).toBe("L");
    ctx = tap(ctx, "log");
    expect(lockCard(ctx)).toMatchObject({ state: "lifting", line: "Set 1 of 2 Right · 70 lbs × 10" });
    ctx = tap(ctx, "log");
    expect(lockCard(ctx)).toMatchObject({ state: "resting", clock: "1:30" });
    expect(lockCard(ctx).line).toBe("Next: set 2 of 2 Left · 70 lbs × 10");
  });

  test("starts with the plan's lead side", () => {
    expect(lockCard(blockDay(row("Lead side: right"), last)).line).toContain("Right");
  });

  test("quick workout: a lone left is followed by its right", () => {
    const ctx = saved(quick(["Single-Leg Press"]), [{ side: "L", weight: 90, reps: 12 }]);
    expect(lockCard(ctx).line).toBe("Set 1 Right · 90 lbs × 12");
    expect(lockCard(tap(ctx, "log")).line).toBe("Next: set 2 Left · 90 lbs × 12");
  });
});

describe("moving through the workout", () => {
  const two = () => blockDay([BENCH, ["Row", { sets: times(2, { reps: 10, weight: 155 }) }]], [benchLast]);

  test("Next leaves the exercise: a later set cannot be saved before an earlier one", () => {
    const ctx = tapAll(two(), "log skip next");
    expect(lockCard(ctx).line).toBe("Set 1 of 2 · 155 lbs × 10");
    // Logging here stays here; the skipped bench sets come back at the end.
    const later = tapAll(ctx, "log skip log skip");
    expect(lockCard(later)).toMatchObject({ title: "Bench Press", segments: ["done", "here", "todo"] });
  });

  test("Back lands on the logged set, where the main button is Undo", () => {
    const ctx = tapAll(two(), "log skip back");
    expect(lockCard(ctx).line).toBe("Logged · Set 1 of 3 · 185 lbs × 8");
    expect(labels(ctx)).toEqual(["Back", "Undo", "Next"]);
    expect(lockCard(ctx).buttons[0].disabled).toBe(true);
    expect(lockCard(tap(ctx, "undo"))).toMatchObject({ line: "Set 1 of 3 · 185 lbs × 8", state: "lifting" });
  });

  test("undoing a middle set empties its row; undoing the last one deletes it", () => {
    const ctx = tapAll(two(), "log skip log skip");
    const [first, second] = ctx.session.sets;
    expect(request(tapAll(ctx, "back back"), "undo")).toEqual({
      call: "updateSet",
      setId: first.id,
      body: { order: 1, reps: "", durationSec: "" },
    });
    expect(request(tap(ctx, "back"), "undo")).toEqual({ call: "deleteSet", setId: second.id });
    const redo = tapAll(ctx, "back back undo");
    expect(lockCard(redo).segments).toEqual(["here", "done", "todo"]);
    expect(request(redo, "log")).toMatchObject({ call: "updateSet", setId: first.id });
  });

  test("a set logged in the app moves the card on", () => {
    const ctx = tapAll(two(), "next back");
    expect(lockCard(ctx).slot.index).toBe(0);
    const other = { call: "createSet", body: { sessionExerciseId: 1, order: 1, reps: 8, weight: 190 } };
    expect(lockCard({ ...ctx, session: applyRequest(ctx.session, other, 77) }).slot.index).toBe(1);
  });

  test("a quick workout stays on an open-ended exercise until Next", () => {
    const ctx = saved(quick(["Squat", "Leg Curl"]), [{ weight: 205, reps: 5 }]);
    expect(lockCard(tapAll(ctx, "log skip log skip")).line).toBe("Set 4 · 205 lbs × 5");
    expect(lockCard(tap(ctx, "next")).title).toBe("Leg Curl");
  });

  test("undo in the app of a row the card filled in keeps the row", () => {
    const ctx = tap(saved(quick(["Squat"]), [{ weight: 205, reps: 5 }, { weight: 205 }]), "log");
    const slot = lockCardSlots(ctx).find((s) => s.set?.id === 2);
    expect(undoSlot(ctx, slot).request).toMatchObject({ call: "updateSet", setId: 2 });
  });
});

describe("rest", () => {
  const ctx = () => blockDay([BENCH], [benchLast]);

  test("counts from timestamps, +15s adds to what is left, then holds at Rest over", () => {
    const rest = tap(ctx(), "log");
    const later = (s) => ({ ...rest, nowMs: rest.nowMs + s * 1000 });
    expect(lockCard(rest).clock).toBe("2:30");
    expect(lockCard(later(60)).clock).toBe("1:30");
    expect(lockCard(tap(later(60), "plus")).clock).toBe("1:45");
    expect(lockCard(later(600))).toMatchObject({ state: "restOver", clock: "Go" });
    expect(lockCard(tap(later(600), "log")).clock).toBe("2:30");
  });

  test("Undo takes back the set just logged and stops the clock", () => {
    const back = tapAll(ctx(), "log undo");
    expect(back.session.sets).toEqual([]);
    expect(lockCard(back)).toMatchObject({ state: "lifting", line: "Set 1 of 3 · 185 lbs × 8" });
  });

  test("rest pref is the fallback, and off means no rest", () => {
    const plain = blockDay([["Curl", { sets: times(2, { reps: 12, weight: 25 }) }]]);
    expect(lockCard(tap(plain, "log")).clock).toBe("2:00");
    plain.prefs.restTimer.enabled = false;
    expect(lockCard(tap(plain, "log")).state).toBe("lifting");
  });

  test("the middle button is never Skip or Undo right after Log", () => {
    const rest = tap(ctx(), "log");
    expect(labels(rest)).toEqual(["Undo", "+15s", "Skip"]);
    expect(labels({ ...rest, restLeft: "minus" })).toEqual(["-15s", "+15s", "Skip"]);
    // Rest off: Log follows Log, but under a new key so hosts can ignore a double tap.
    const off = { ...ctx(), prefs: { ...ctx().prefs, restTimer: { enabled: false } } };
    expect(lockCard(tap(off, "log")).buttons[1].key).not.toBe(lockCard(off).buttons[1].key);
  });
});

describe("the ends of a workout", () => {
  const done = () => tapAll(blockDay([BENCH], [benchLast]), "log skip log skip log");

  test("all sets logged: no rest, Undo and Open", () => {
    expect(lockCard(done())).toMatchObject({ state: "allLogged", line: "3 sets · finish in the app" });
    expect(tapLockCard(done(), "open")).toEqual({ open: true });
    expect(lockCard(tap(done(), "undo")).line).toBe("Set 3 of 3 · 180 lbs × 8");
  });

  test("finished: a summary for 15 minutes", () => {
    const ctx = done();
    ctx.session = { ...ctx.session, completedAt: new Date(at(42)).toISOString() };
    expect(lockCard({ ...ctx, nowMs: at(43) })).toMatchObject({ state: "finished", line: "3 sets · 42 min · 4400 lbs" });
    expect(lockCard({ ...ctx, nowMs: at(57) }).visible).toBe(false);
  });

  test("90 minutes idle asks, Keep going resets, 3 hours closes", () => {
    const ctx = tap(blockDay([BENCH], [benchLast]), "log");
    const idle = { ...ctx, nowMs: ctx.nowMs + LOCK_CARD_TIMES.idleAskMs };
    expect(lockCard(idle)).toMatchObject({ state: "idle", line: "Last set 1 h 30 min ago" });
    expect(lockCard(tap(idle, "keep"))).toMatchObject({ state: "lifting", line: "Set 2 of 3 · 185 lbs × 8" });
    expect(lockCard({ ...ctx, nowMs: ctx.nowMs + LOCK_CARD_TIMES.idleCloseMs })).toEqual({ visible: false, reason: "idle" });
  });

  test("signed out, waiting to sync, swiped away, discarded", () => {
    const ctx = tap(blockDay([BENCH], [benchLast]), "log");
    expect(labels({ ...ctx, signedOut: true })).toEqual(["Open to sign in"]);
    expect(lockCard({ ...ctx, queued: { sets: 2 } }).waiting).toBe("2 sets waiting to sync");
    expect(lockCard({ ...ctx, dismissed: true }).visible).toBe(false);
    expect(lockCard({ ...ctx, session: null }).visible).toBe(false);
  });

  test("a button that is not on the card does nothing", () => {
    expect(tapLockCard(tap(blockDay([BENCH], [benchLast]), "log"), "log", 1)).toBeNull();
  });
});
