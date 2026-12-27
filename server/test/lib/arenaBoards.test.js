const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. weekFaces
   and hallLines use nothing imported, so the module evaluates with its imports dropped. */
const src = fs
  .readFileSync(path.join(__dirname, "../../../client/src/lib/arenaBoards.js"), "utf8")
  .replace(/^import [^;]*;/gm, "")
  .replace(/^export /gm, "");
const workoutDay = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/workoutDay.js"), "utf8").replace(/^export /gm, "");
const { weekFaces, hallLines, blockBoard, seatSpot } = new Function(`${workoutDay}\n${src}\nreturn { weekFaces, hallLines, blockBoard, seatSpot };`)();

describe("Home's scoreboard", () => {
  test("cycles sets, workouts and records - never Top set or Top gain", () => {
    const summary = {
      prs: [{}, {}],
      perExercise: [{ name: "Bench Press", topSet: { weight: 260, reps: 5 }, e1rmSeries: [{ e1rm: 250 }, { e1rm: 290 }] }],
    };
    expect(weekFaces({ sets: 29, workouts: 3, summary })).toEqual([
      ["7 DAYS", "29 SETS"],
      ["WORKOUTS", "3"],
      ["RECORDS", "2"],
    ]);
  });

  test("no records, no records face", () => {
    expect(weekFaces({ sets: 1, workouts: 1, summary: { prs: [] } })).toHaveLength(2);
  });
});

/* A block of `weeks` weeks of `days` days, the first `done` days done. */
const blockOf = (weeks, days, done = 0, current = 1) =>
  blockBoard({
    progress: {
      currentWeekOrder: current,
      weeks: Array.from({ length: weeks }, (_, w) => ({
        order: w + 1,
        days: Array.from({ length: days }, (_, d) => ({ status: w * days + d < done ? "done" : "todo" })),
      })),
    },
  });

describe("the halls' boards", () => {
  test.each([
    [0, ["0", "WORKOUTS"]],
    [1, ["1", "WORKOUT"]],
    [24, ["24", "WORKOUTS"]],
  ])("History with %i workouts", (workouts, lines) => {
    expect(hallLines("history", { workouts })).toEqual(lines);
  });

  test("Library with no block", () => {
    expect(hallLines("library", { workouts: 5, block: null })).toEqual(["NO BLOCK", "RUNNING"]);
  });

  test.each([1, 6, 12])("Library names the current week of a %i-week block", (weeks) => {
    for (let days = 2; days <= 7; days += 1) {
      const current = Math.min(3, weeks);
      expect(hallLines("library", { block: blockOf(weeks, days, 1, current) })).toEqual([`BLOCK W${current}`, ""]);
    }
  });

  test.each([
    [1, ["STREAK", "1 WEEK"]],
    [8, ["STREAK", "8 WEEKS"]],
    [12, ["STREAK", "12 WEEKS"]],
  ])("History with a streak of %i", (streak, lines) => {
    expect(hallLines("history", { workouts: 40, streak })).toEqual(lines);
  });

  test("Profile counts workouts, toward its banners", () => {
    expect(hallLines("profile", { workouts: 0, streak: 0 })).toEqual(["WORKOUTS", "0"]);
    for (const place of ["library", "history", "profile"]) {
      expect(hallLines(place, { known: false })).toEqual([place.toUpperCase(), "--"]); // still loading
    }
    expect(hallLines("profile", { workouts: 24, streak: 8 })).toEqual(["WORKOUTS", "24"]);
  });
});

describe("the open workout's section in History's stands", () => {
  const DAY = 86400000;
  const midnight = 1000 * DAY;
  const done = (id, daysAgo, hour = 12) => ({ id, completedAt: new Date(midnight - daysAgo * DAY - hour * 3600000).toISOString() });

  test("the newest one when none is picked; today is the last section of the front row", () => {
    expect(seatSpot([done(1, 9), done(2, 0)], null, midnight)).toEqual({ week: 10, day: 6, nth: 0 });
  });

  test("the picked one, a week back is a row up in the same section", () => {
    expect(seatSpot([done(1, 7), done(2, 0)], 1, midnight)).toEqual({ week: 9, day: 6, nth: 0 });
    expect(seatSpot([done(1, 3, 20), done(2, 3, 2)], 2, midnight)).toEqual({ week: 10, day: 3, nth: 1 });
  });

  test("none, or older than the stands", () => {
    expect(seatSpot([], null, midnight)).toBeNull();
    expect(seatSpot([done(1, 77)], 1, midnight)).toBeNull();
  });
});
