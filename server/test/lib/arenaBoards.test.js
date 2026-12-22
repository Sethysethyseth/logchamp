const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. weekFaces
   and hallLines use nothing imported, so the module evaluates with its imports dropped. */
const src = fs
  .readFileSync(path.join(__dirname, "../../../client/src/lib/arenaBoards.js"), "utf8")
  .replace(/^import [^;]*;/gm, "")
  .replace(/^export /gm, "");
const { weekFaces, hallLines, blockBoard } = new Function(`${src}\nreturn { weekFaces, hallLines, blockBoard };`)();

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
    expect(hallLines("library", { workouts: 5, block: null })).toEqual(["PROGRAMS", "NONE YET"]);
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
  ])("Profile with a streak of %i", (streak, lines) => {
    expect(hallLines("profile", { workouts: 40, streak })).toEqual(lines);
  });

  test("Profile with no streak counts workouts", () => {
    expect(hallLines("profile", { workouts: 0, streak: 0 })).toEqual(["WORKOUTS", "0"]);
    expect(hallLines("profile", { workouts: 1, streak: 0 })).toEqual(["WORKOUTS", "1"]);
    expect(hallLines("profile", { workouts: 24, streak: 0 })).toEqual(["WORKOUTS", "24"]);
  });
});
