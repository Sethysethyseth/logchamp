const fs = require("fs");
const path = require("path");

const read = (name) =>
  fs
    .readFileSync(path.join(__dirname, "../../../client/src/lib", name), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export /gm, "");
const lib = (name, out) =>
  new Function(
    `${["workoutDay.js", name].map(read).join("\n")}\nreturn { ${out} };`
  )();
const { shownAt } = lib("glance.js", "shownAt");
const { lastSevenDays, sessionLifts, nextMilestone, libraryPick } = lib(
  "glanceFacts.js",
  "lastSevenDays, sessionLifts, nextMilestone, libraryPick"
);

describe("shownAt: how much of the page shows at a scroll", () => {
  test("follows the scroll with no pin", () => {
    expect([-1, 0, 0.4, 1, 3].map((r) => shownAt(r, null))).toEqual([0, 0, 0.4, 1, 1]);
  });
  test("stopped partway it stays finished, and carries on from there without a jump", () => {
    expect(shownAt(0.5, [0.5, 1])).toBe(1);
    expect(shownAt(0.8, [0.5, 1])).toBe(1);
    expect(shownAt(0.25, [0.5, 1])).toBe(0.5);
    expect(shownAt(0.2, [0.2, 0])).toBe(0);
    expect(shownAt(0.1, [0.2, 0])).toBe(0);
    expect(shownAt(0.6, [0.2, 0])).toBeCloseTo(0.5);
  });
  test("both ends are always reached", () => {
    expect(shownAt(0, [0.5, 1])).toBe(0);
    expect(shownAt(1, [0.2, 0])).toBe(1);
  });
});

describe("the last seven days", () => {
  const now = new Date(2026, 11, 23, 15);
  const at = (day, hour = 12) => ({ completedAt: new Date(2026, 11, day, hour).toISOString() });
  test("today is the last square; two in a day light one square and count twice", () => {
    expect(lastSevenDays([at(23), at(23, 9), at(17, 1), at(16, 23), { completedAt: null }], now)).toEqual({
      days: [true, false, false, false, false, false, true],
      workouts: 3,
    });
  });
  test("nothing in", () => {
    expect(lastSevenDays(null, now).workouts).toBe(0);
  });
});

test("a workout's lifts: even sets, a heaviest set, bodyweight", () => {
  const set = (exerciseName, weight, reps) => ({ weight, reps, sessionExercise: { exerciseName } });
  expect(
    sessionLifts({
      sets: [set("Squat", 275, 5), set("Row", 135, 8), set("Squat", 275, 5), set("Row", 155, 6), set("Dip", null, 12), set(null, 5, 5)],
    })
  ).toEqual([
    { name: "Squat", sets: 2, weight: 275, reps: 5, even: true },
    { name: "Row", sets: 2, weight: 155, reps: 6, even: false },
    { name: "Dip", sets: 1, weight: null, reps: 12, even: true },
  ]);
  expect(sessionLifts(null)).toEqual([]);
});

test.each([
  [0, { at: 1, left: 1 }],
  [1, { at: 100, left: 99 }],
  [51, { at: 100, left: 49 }],
  [100, { at: 1000, left: 900 }],
  [1000, null],
])("after %i workouts the next milestone", (n, next) => {
  expect(nextMilestone(n)).toEqual(next);
});

describe("Library's one block", () => {
  const blocks = [{ id: 1, isDraft: true }, { id: 2 }, { id: 3 }, { id: 4 }];
  const run = (doneDays, endedAt) => ({ doneDays, totalDays: 18, endedAt });
  test("running, then the paused one closest to done, then one to start, then none", () => {
    expect(libraryPick({ activeRun: { id: 9 }, blocks }).kind).toBe("running");
    const leftOff = { 1: run(18), 2: run(4, "2026-12-20"), 3: run(17, "2026-11-01"), 4: run(17, "2026-12-01") };
    expect(libraryPick({ blocks, leftOff })).toEqual({ kind: "paused", block: blocks[3], leftOff: leftOff[4] });
    expect(libraryPick({ blocks })).toEqual({ kind: "ready", block: blocks[1] });
    expect(libraryPick({ blocks: [blocks[0]] })).toEqual({ kind: "none" });
  });
});
