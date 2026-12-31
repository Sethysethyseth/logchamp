const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/dropSets.js"), "utf8");
const { dropGain, dropsLifted, dropsVerdict, nextWeight, realDrops, stepsOf } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { dropGain, dropsLifted, dropsVerdict, nextWeight, realDrops, stepsOf };`
)();
const steps = (...pairs) => pairs.map(([weight, reps]) => ({ weight, reps }));

describe("drop sets on the client", () => {
  test("the next weight: last time's when it is lighter, else about 20% off, always lighter", () => {
    expect(nextWeight(150, { weight: 115, reps: 8 })).toBe("115");
    expect(nextWeight(150, { weight: 160, reps: 8 })).toBe("120");
    expect(nextWeight("52.5", null, "kg")).toBe("42.5");
    expect(nextWeight(10, null)).toBe("5");
    expect(nextWeight("", null)).toBe("");
  });

  test("more weight for fewer reps is not a decline", () => {
    const before = steps([145, 11], [115, 9], [90, 9]);
    expect(dropGain(steps([150, 10], [120, 8], [95, 8]), before)).toBeGreaterThan(0);
    expect(dropGain(steps([150, 10]), before)).toBeNull();
  });

  test("down to bodyweight compares on reps; a blank box is not zero; a third decimal is rounded off", () => {
    expect(dropGain(steps([25, 6], [0, 6]), steps([25, 6], [0, 5]))).toBeCloseTo(10);
    expect(realDrops([{ weight: "", reps: "5" }, { weight: "0", reps: "5" }, { weight: "100.126", reps: "4" }])).toEqual(steps([0, 5], [100.13, 4]));
  });

  test("the verdict needs 3 workouts", () => {
    const day = (date, ...pairs) => ({ date: `2026-12-${date}T17:00:00Z`, steps: steps(...pairs) });
    const days = [day("08", [140, 10], [110, 9]), day("15", [145, 10], [115, 9]), day("22", [150, 10], [120, 9])];
    expect(dropsVerdict(days.slice(0, 2)).text).toBe("Just started");
    expect(dropsVerdict(days).text).toBe("Up 8%");
    expect(dropsVerdict([days[0], days[0], days[0]]).text).toBe("Holding steady");
  });

  test("a plain set has one step and lifts nothing extra", () => {
    expect(stepsOf({ weight: 100, reps: 5, drops: null })).toEqual(steps([100, 5]));
    expect(dropsLifted({ weight: 100, reps: 5 })).toBe(0);
    expect(dropsLifted({ weight: 100, reps: 5, drops: steps([80, 5], [60, 10]) })).toBe(1000);
  });
});
