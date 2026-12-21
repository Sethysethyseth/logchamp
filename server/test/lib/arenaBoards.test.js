const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. weekFaces
   uses nothing imported, so the module evaluates with its imports dropped. */
const src = fs
  .readFileSync(path.join(__dirname, "../../../client/src/lib/arenaBoards.js"), "utf8")
  .replace(/^import [^;]*;/gm, "")
  .replace(/^export /gm, "");
const { weekFaces } = new Function(`${src}\nreturn { weekFaces };`)();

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
