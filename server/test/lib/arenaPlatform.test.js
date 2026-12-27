const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only: join the
   module with the ones it imports, imports and exports dropped. */
const lib = (name) =>
  fs
    .readFileSync(path.join(__dirname, "../../../client/src/lib", name), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export /gm, "");
const scope = (name, out) => `const { ${out} } = (() => {\n${lib(name)}\nreturn { ${out} };\n})();`;
const { platformFor, muscleNamed, blockStand } = new Function(
  [
    scope("arenaPick.js", "pickedLift"),
    scope("arenaSheet.js", "ledFit"),
    scope("executionVerdict.js", "buildExecutionVerdict"),
    scope("liftGear.js", "boardName, gearFor"),
    lib("arenaPlatform.js"),
    "return { platformFor, muscleNamed, blockStand };",
  ].join("\n")
)();

const summary = {
  perExercise: [
    { exerciseId: "a", name: "Barbell Bench Press", topSet: { weight: 220, reps: 5 }, matchedEffortTrend: { delta: 5 } },
    { exerciseId: "b", name: "Incline Dumbbell Press", topSet: { weight: 82.5, reps: 8 }, matchedEffortTrend: { delta: 9 } },
  ],
  perMuscle: [
    { muscle: "chest", effectiveSets: 3 },
    { muscle: "middle back", effectiveSets: 6 },
    { muscle: "Quadriceps", effectiveSets: 1 },
  ],
  execution: [
    { loadAdherence: 1, volumeAdherence: 1, effortDrift: 0 },
    { loadAdherence: 1, volumeAdherence: 1, effortDrift: 0 },
    { loadAdherence: 1, volumeAdherence: 1, effortDrift: 0 },
    { loadAdherence: 1, volumeAdherence: 0.8, effortDrift: 0 },
    { loadAdherence: null, volumeAdherence: null, effortDrift: null },
  ],
};

describe("Strength and Exercises share one platform", () => {
  test("the picked lift's gear, its top set on the board", () => {
    const at = platformFor("strength", summary, { lift: "a" });
    expect(at).toMatchObject({ gear: "bench", weight: 220, lines: ["BENCH", "220 X 5"] });
    expect(platformFor("exercises", summary, { lift: "a" })).toEqual(at);
  });
  test("no pick: the biggest gain at the same effort", () => {
    expect(platformFor("strength", summary, {})).toMatchObject({ gear: "db", lines: ["INC PRESS", "82.5 X 8"] });
  });
  test("a top set without reps, and a new weight is a new landing", () => {
    const one = { perExercise: [{ exerciseId: "a", name: "Barbell Squat", topSet: { weight: 300, reps: null } }] };
    const two = { perExercise: [{ exerciseId: "a", name: "Barbell Squat", topSet: { weight: 305, reps: null } }] };
    expect(platformFor("strength", one).lines).toEqual(["SQUAT", "300"]);
    expect(platformFor("strength", one).key).not.toBe(platformFor("strength", two).key);
  });
  test("a rep target loads its own weight and the board says so, sets in range or not", () => {
    const target = { name: "Barbell Bench Press", reps: 3, weight: 232.5 };
    for (const lift of ["a", null]) {
      const at = platformFor("exercises", summary, { lift, target });
      expect(at).toMatchObject({ gear: "bench", weight: 232.5, lines: ["BENCH", "3RM 232.5"] });
      expect(at.key).not.toBe(platformFor("exercises", summary, { lift }).key);
    }
  });
});

describe("Muscles", () => {
  test("the figure glows by share of the top muscle, which the board names", () => {
    const at = platformFor("muscles", summary);
    expect(at.lines).toEqual(["MID BACK", "6 SETS"]);
    expect(at.bodies).toEqual({ heat: { chest: 0.5, "middle back": 1, quadriceps: 1 / 6 }, selected: null });
  });
  test("the board turns to whoever has waited longest, from five days on", () => {
    const rows = (abs, biceps) => ({
      perMuscle: [
        { muscle: "Quadriceps", effectiveSets: 4.4, daysSinceLast: 1 },
        { muscle: "Abdominals", effectiveSets: 1, daysSinceLast: abs },
        { muscle: "Biceps", effectiveSets: 2, daysSinceLast: biceps },
      ],
    });
    const top = ["QUADS", "4.4 SETS"];
    expect(platformFor("muscles", rows(26, 9)).faces).toEqual([top, ["DUE ABS", "26 DAYS"]]);
    expect(platformFor("muscles", rows(9, 26)).faces).toEqual([top, ["BICEPS", "DUE 26 D"]]);
    expect(platformFor("muscles", rows(9, 9)).faces[1][0]).toBe("DUE ABS"); // a tie: the one with less work
    expect(platformFor("muscles", rows(4, null)).faces).toBeUndefined();
    expect(platformFor("muscles", rows(26, 9), { muscle: "Biceps" }).faces).toBeUndefined();
  });
  test("a tapped muscle takes the board and never lands the figure again", () => {
    const at = platformFor("muscles", summary, { muscle: "Quadriceps" });
    expect(at.lines).toEqual(["QUADS", "1 SET"]);
    expect(at.bodies.selected).toBe("quadriceps");
    expect(at.key).toBe(platformFor("muscles", summary).key);
  });
  test("a muscle with no work in the range still answers", () => {
    expect(platformFor("muscles", summary, { muscle: "calves" }).lines).toEqual(["CALVES", "0 SETS"]);
  });
  test("a tap on the figure becomes the summary's own name", () => {
    expect(muscleNamed(summary, "quadriceps")).toBe("Quadriceps");
    expect(muscleNamed(summary, "glutes")).toBe("glutes");
  });
});

describe("Execution", () => {
  test("a stack per paired lift, bright when on plan", () => {
    const at = platformFor("execution", summary);
    expect(at.lines).toEqual(["ON PLAN", "75%"]);
    expect(at.plan).toEqual([{ done: 1, ok: true }, { done: 1, ok: true }, { done: 1, ok: true }, { done: 0.8, ok: false }]);
  });
  test("six stacks at most, the share counts them all", () => {
    const execution = Array.from({ length: 10 }, (_, i) => ({ loadAdherence: 1, volumeAdherence: i < 8 ? 1 : 0.5, effortDrift: 0 }));
    const at = platformFor("execution", { execution });
    expect(at.plan).toHaveLength(6);
    expect(at.lines[1]).toBe("80%");
  });
});

test("nothing logged: an empty platform and the view's name", () => {
  for (const view of ["strength", "muscles", "exercises", "execution"]) {
    expect(platformFor(view, { perExercise: [], perMuscle: [], execution: [] })).toEqual({ key: "", lines: [view.toUpperCase(), "--"] });
    expect(platformFor(view, null)).toEqual({ key: "", lines: [view.toUpperCase(), ""] });
  }
});

describe("one block on the platform", () => {
  const block = {
    run: { id: 4, currentWeek: 3, weeksTotal: 8 },
    weeks: [1, 2, 3, 4].map((week) => ({ week, plannedSets: 10, loggedSets: [10, 5, 12, 0][week - 1] })),
    lifts: [{ key: "b", name: "Barbell Bench Press", weeks: [{ top: { weight: 185, reps: 5 } }, { top: { weight: 190, reps: 5 } }, { top: null }] }],
  };
  test("a stack per week so far, never taller than its plan", () => {
    expect(blockStand(block)).toMatchObject({
      lines: ["WEEK 3", "OF 8"],
      plan: [{ done: 1, ok: true }, { done: 0.5, ok: false }, { done: 1, ok: true }],
    });
  });
  test("an open lift stands there with its latest top set", () => {
    expect(blockStand(block, "b")).toMatchObject({ gear: "bench", weight: 190, lines: ["BENCH", "190 X 5"] });
  });
  test("nothing logged, or still loading: an empty platform", () => {
    const fresh = { ...block, weeks: block.weeks.map((w) => ({ ...w, loggedSets: 0 })) };
    expect(blockStand(fresh).plan).toBeUndefined();
    expect(blockStand(null).lines).toEqual(["BLOCKS", ""]);
  });
});
