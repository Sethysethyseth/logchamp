const fs = require("fs");
const path = require("path");

const src = fs
  .readFileSync(path.join(__dirname, "../../../client/src/lib/newBest.js"), "utf8")
  .replace(/^export /gm, "");
const newBest = new Function(`${src}\nreturn newBest;`)();

const pr = (type, exerciseName, weight, reps, performedAt, value = weight) => ({ type, exerciseName, weight, reps, performedAt, value });
const MON = "2026-12-14T17:00:00.000Z";
const WED = "2026-12-16T17:00:00.000Z";
const WED2 = "2026-12-16T17:20:00.000Z";

describe("newBest", () => {
  test("the latest day's heaviest weight record, with its own e1RM", () => {
    const prs = [
      pr("weightPR", "Barbell Squat", 260, 5, MON),
      pr("weightPR", "Barbell Bench Press", 220, 5, WED),
      pr("e1rmPR", "Barbell Bench Press", 220, 5, WED, 256.67),
      pr("weightPR", "Incline Dumbbell Press", 82.5, 8, WED2),
    ];
    expect(newBest(prs)).toEqual({ name: "Barbell Bench Press", weight: 220, reps: 5, e1rm: 256.67, at: WED, more: 3 });
  });
  test("a heavier set that is only a rep record does not win", () => {
    const prs = [pr("repsAtWeightPR", "Barbell Deadlift", 300, 8, WED, 8), pr("weightPR", "Barbell Bench Press", 220, 5, WED)];
    expect(newBest(prs)).toMatchObject({ name: "Barbell Bench Press", e1rm: null });
  });
  test("only rep records: the heaviest of them", () => {
    const prs = [pr("repsAtWeightPR", "Pullups", 25, 8, WED, 8), pr("repsAtWeightPR", "Barbell Deadlift", 300, 8, WED, 8)];
    expect(newBest(prs)).toMatchObject({ name: "Barbell Deadlift", weight: 300, more: 1 });
  });
  test("another set's e1RM is not borrowed", () => {
    const prs = [pr("weightPR", "Barbell Squat", 260, 3, WED), pr("e1rmPR", "Barbell Squat", 250, 8, WED, 316)];
    expect(newBest(prs).e1rm).toBeNull();
  });
  test("nothing to load: no card", () => {
    expect(newBest([])).toBeNull();
    expect(newBest(null)).toBeNull();
    expect(newBest([pr("repsAtWeightPR", "Pullups", 0, 14, WED, 14)])).toBeNull();
  });
});
