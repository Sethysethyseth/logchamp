const fs = require("fs");
const path = require("path");

/* The client file is an ES module whose one import sessionTopSet does not use:
   drop it and the `export`s to run it here (as liftGear.test.js does). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/sessionFacts.js"), "utf8");
const { sessionTopSet } = new Function(
  `${src.replace(/^import .*$/gm, "").replace(/^export /gm, "")}\nreturn { sessionTopSet };`
)();

const set = (weight, reps, exerciseName) => ({
  weight,
  reps,
  ...(exerciseName ? { sessionExercise: { exerciseName } } : {}),
});

describe("sessionTopSet", () => {
  it("names the lift the heaviest set belongs to", () => {
    const sets = [set(135, 10, "Barbell Squat"), set(170, 8, "Barbell Deadlift"), set(95, 5, "Curl")];
    expect(sessionTopSet({ sets })).toEqual({ weight: 170, reps: 8, name: "Barbell Deadlift" });
  });

  it("takes the lift with more reps when the weights tie", () => {
    const sets = [set(100, 3, "A"), set(100, 6, "B")];
    expect(sessionTopSet({ sets }).name).toBe("B");
  });

  it("has a null name when the payload carries none", () => {
    expect(sessionTopSet({ sets: [set(100, 5)] })).toEqual({ weight: 100, reps: 5, name: null });
  });

  it("is null with no weighted set", () => {
    expect(sessionTopSet({ sets: [] })).toBeNull();
    expect(sessionTopSet({ sets: [set(null, 8, "Pullups")] })).toBeNull();
  });
});
