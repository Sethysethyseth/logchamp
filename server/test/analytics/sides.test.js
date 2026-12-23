const { countSets, foldSides } = require("../../src/analytics/sides");
const { enrichSet } = require("../../src/analytics/enrichSet");
const { computeExecutionFidelity } = require("../../src/analytics/planVsActual");

const row = (side, weight = 50, reps = 8, effortRir = 2) => ({ side, weight, reps, effortRir });

describe("left and right rows are one set against a plan", () => {
  test("countSets: pairs once, plain rows each, a lone side still counts", () => {
    expect(countSets([row("L"), row("R"), row("L"), row("R")])).toBe(2);
    expect(countSets([row(null), row(null)])).toBe(2);
    expect(countSets([row("L"), row("R"), row("L")])).toBe(2);
    expect(countSets([])).toBe(0);
  });

  test("foldSides: nth left with nth right, averaged; plain rows untouched", () => {
    const plain = row(null, 100);
    expect(foldSides([row("L", 50, 8), row("R", 60, 6, null), plain, row("R", 40)])).toEqual([
      { side: null, weight: 55, reps: 7, effortRir: 2 },
      plain,
      row("R", 40),
    ]);
  });

  test("execution: 3 planned per side, 3 left and 3 right logged = 100% volume", () => {
    const sets = ["L", "R", "L", "R", "L", "R"].map((side, i) =>
      enrichSet({
        performedAt: new Date("2026-12-01T10:00:00Z"),
        exerciseName: "Split Squat with Dumbbells",
        weight: 40,
        reps: 8,
        rir: 2,
        order: i + 1,
        side,
        templateExerciseId: "block:1",
      })
    );
    const [out] = computeExecutionFidelity(sets, {
      "block:1": { sets: Array(3).fill({ reps: 8, weight: 40, rir: 2 }) },
    });
    expect(out).toMatchObject({ volumeAdherence: 1, loadAdherence: 1, effortDrift: 0 });
    expect(out.actual.setsPerSession).toBe(3);
  });
});
