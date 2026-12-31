const { enrichSet, buildSummary, buildExerciseDetail } = require("../../src/analytics");
const { buildDropHistory, realDrops } = require("../../src/analytics/dropSets");
const { buildLastPerformance } = require("../../src/analytics/lastPerformance");
const { validateDrops } = require("../../src/lib/numericValidators");

const from = new Date("2026-12-01T00:00:00Z");
const to = new Date("2026-12-29T00:00:00Z");
const set = (day, weight, reps, drops, extra) =>
  enrichSet({
    exerciseName: "Leg Extensions",
    exerciseId: "Leg_Extensions",
    performedAt: `2026-12-${day}T17:00:00Z`,
    weight,
    reps,
    rir: 1,
    drops,
    ...extra,
  });
const drops = [{ weight: 120, reps: 9 }, { weight: 95, reps: 8 }];
const detail = (sets) => buildExerciseDetail(sets, { exerciseId: "Leg_Extensions", from, to });

describe("drop sets", () => {
  test("add volume and nothing else: strength reads the same with and without them", () => {
    const plain = [set("08", 150, 12), set("15", 150, 10), set("22", 150, 10)];
    const dropped = [set("08", 150, 12), set("15", 150, 10, drops), set("22", 150, 10, drops)];
    const same = ["topSet", "topSets", "bestE1rm", "e1rmHistory", "personalRecords", "weightClimb", "matchedEffortTrend", "repTargets"];
    const [a, b] = [detail(plain), detail(dropped)];
    for (const key of same) expect({ [key]: b[key] }).toEqual({ [key]: a[key] });
    const summary = (sets) =>
      buildSummary(sets, { from, to, planLookup: {}, userExercises: [], allTimeEnrichedSets: sets });
    expect(summary(dropped).perExercise).toEqual(summary(plain).perExercise);
  });

  test("each lighter step is a full set in sets a week", () => {
    const weeks = detail([set("22", 150, 12), set("22", 150, 10, drops)]).weeklyVolume;
    const week = weeks.find((w) => w.effectiveSets > 0);
    expect(week).toMatchObject({ effectiveSets: 4, stimulatingSets: 4, drops: 2 });
    expect(detail([set("22", 150, 12)]).weeklyVolume.some((w) => "drops" in w)).toBe(false);
  });

  test("muscles get the full sets too; the start keeps its own effort, a drop is to failure", () => {
    const [plain, dropped] = [set("22", 150, 12, null, { rir: 4 }), set("22", 150, 12, drops, { rir: 4 })];
    const [muscle] = Object.keys(plain.metrics.effectiveContribution);
    const share = plain.metrics.effectiveContribution[muscle];
    expect(dropped.metrics.effectiveContribution[muscle]).toBeCloseTo(share * 3);
    expect(dropped.metrics.stimulatingContribution[muscle]).toBeCloseTo(share * 2.6);
    expect(plain.input).not.toHaveProperty("drops");
  });

  test("no RIR on the start: volume counts, effort stays unknown", () => {
    const week = detail([set("22", 150, 10, drops, { rir: null })]).weeklyVolume.at(-1);
    expect(week).toMatchObject({ effectiveSets: 3, stimulatingSets: null });
  });

  test("history: the heaviest drop set of each workout, oldest first, null without one", () => {
    const days = buildDropHistory([
      set("22", 150, 10, drops),
      set("15", 145, 11, drops),
      set("22", 140, 15, drops),
      set("29", 155, 9),
    ]);
    expect(days.map((d) => d.steps[0])).toEqual([{ weight: 145, reps: 11 }, { weight: 150, reps: 10 }]);
    expect(days[1]).toMatchObject({ total: 150 * 10 + 120 * 9 + 95 * 8, steps: [{ weight: 150, reps: 10 }, ...drops] });
    expect(detail([set("22", 150, 10)]).dropSets).toBeNull();
  });

  test("last time carries the steps for the logger", () => {
    const [row] = buildLastPerformance({
      targets: [{ sessionExerciseId: 1, exerciseId: "Leg_Extensions", exerciseName: "Leg Extensions" }],
      priorSessions: [
        {
          performedAt: "2026-12-22T17:00:00Z",
          exercises: [{ exerciseId: "Leg_Extensions", exerciseName: "Leg Extensions", sets: [{ order: 1, weight: 150, reps: 10, drops }] }],
        },
      ],
    });
    expect(row.sets[0].drops).toEqual(drops);
  });

  test("half-filled steps never count", () => {
    expect(realDrops([{ weight: "120", reps: 8 }, { weight: 90, reps: "" }, null, { weight: null, reps: 5 }])).toEqual([{ weight: 120, reps: 8 }]);
    expect(realDrops("nope")).toEqual([]);
  });

  test("a bodyweight step counts as a set and lifts nothing extra", () => {
    const [plain, dropped] = [set("22", 25, 6), set("22", 25, 6, [{ weight: 0, reps: 5 }])];
    expect(detail([dropped]).weeklyVolume.find((w) => w.effectiveSets > 0)).toMatchObject({ effectiveSets: 2, drops: 1 });
    expect(dropped.metrics.volumeLoad).toBe(plain.metrics.volumeLoad);
  });
});

describe("validateDrops", () => {
  test("keeps weight and reps only, and an empty list is none", () => {
    expect(validateDrops([{ weight: "102.5", reps: 8, note: "x" }])).toEqual({ ok: true, value: [{ weight: 102.5, reps: 8 }] });
    expect(validateDrops([{ weight: 0, reps: 5 }])).toEqual({ ok: true, value: [{ weight: 0, reps: 5 }] }); // bodyweight
    expect(validateDrops([])).toEqual({ ok: true, value: null });
    expect(validateDrops(null)).toEqual({ ok: true, value: null });
  });
  test.each([
    ["not a list", { weight: 1, reps: 1 }],
    ["text", "120x8"],
    ["no reps", [{ weight: 120 }]],
    ["zero reps", [{ weight: 100, reps: 0 }]],
    ["minus reps", [{ weight: 100, reps: -1 }]],
    ["an empty step", [null]],
    ["too many", Array(11).fill({ weight: 10, reps: 10 })],
  ])("refuses %s", (_, value) => {
    const out = validateDrops(value);
    expect(out.ok).toBe(false);
    expect(typeof out.error).toBe("string");
  });
});
