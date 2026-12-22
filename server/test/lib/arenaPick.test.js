const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as homeBoard.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/arenaPick.js"), "utf8");
const { pickedLift, readArenaPick, setArenaPick, subscribeArenaPick } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { pickedLift, readArenaPick, setArenaPick, subscribeArenaPick };`
)();

const row = (exerciseId, weight, delta) => ({
  exerciseId,
  topSet: weight == null ? null : { weight, reps: 5 },
  matchedEffortTrend: delta == null ? null : { delta },
});

describe("pickedLift", () => {
  const rows = [row("a", 300, 5), row("b", 200, 20), row("c", null, 90)];
  it("keeps the picked lift", () => expect(pickedLift(rows, "a").exerciseId).toBe("a"));
  it("defaults to the biggest matched-effort gain with a top set", () => {
    expect(pickedLift(rows, null).exerciseId).toBe("b");
    expect(pickedLift(rows, "c").exerciseId).toBe("b");
    expect(pickedLift(rows, "gone").exerciseId).toBe("b");
  });
  it("falls back to the heaviest top set when nothing gained", () => {
    expect(pickedLift([row("a", 100, -4), row("b", 200, null)], null).exerciseId).toBe("b");
  });
  it("is null with nothing to show", () => {
    expect(pickedLift([], null)).toBeNull();
    expect(pickedLift(undefined, "a")).toBeNull();
    expect(pickedLift([row("c", null, 90)], null)).toBeNull();
  });
});

describe("the pick store", () => {
  it("merges, and tells listeners only about a change", () => {
    const heard = jest.fn();
    const off = subscribeArenaPick(heard);
    setArenaPick({ lift: "a" });
    setArenaPick({ lift: "a" });
    setArenaPick({ muscle: "chest" });
    expect(readArenaPick()).toEqual({ lift: "a", target: null, muscle: "chest" });
    expect(heard).toHaveBeenCalledTimes(2);
    off();
    setArenaPick({ lift: null });
    expect(heard).toHaveBeenCalledTimes(2);
  });
  it("drops the rep target with its lift, and keeps it for anything else", () => {
    const target = { name: "Barbell Squat", reps: 3, weight: 285 };
    setArenaPick({ lift: "a", target });
    setArenaPick({ lift: "a", muscle: "quadriceps" });
    expect(readArenaPick().target).toBe(target);
    setArenaPick({ lift: "b" });
    expect(readArenaPick().target).toBeNull();
  });
});
