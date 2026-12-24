const { buildBlockSummary } = require("../../src/analytics/blockSummary");
const { buildUserExerciseIndex } = require("../../src/analytics/userExercises");

const SQUAT_ID = "Barbell_Squat";
const BENCH_ID = "Barbell_Bench_Press_-_Medium_Grip";
const BSS_USER_ID = 7;

const RUN = {
  id: 10,
  startedAt: new Date("2026-11-02T00:00:00.000Z"),
  endedAt: null,
};
const NOW = new Date("2026-11-20T12:00:00.000Z");

const userIndex = buildUserExerciseIndex([
  { id: BSS_USER_ID, name: "Bulgarian Split Squat", muscles: { quadriceps: "primary" } },
]);

function plannedSets(n, weight) {
  return Array.from({ length: n }, (_, i) => ({
    order: i + 1,
    reps: 5,
    repsMax: null,
    weight,
    rpe: null,
    rir: null,
    durationSec: null,
  }));
}

// 3 weeks x 2 workouts. Day A: squat (3 planned rows; weight 100 in week 1
// only) + Bulgarian split squat (per side, targetSets 2, no rows). Day B:
// bench (targetSets 3, no rows). 8 planned sets per week.
function threeWeekTemplate() {
  return {
    id: 1,
    name: "Strength 3",
    weeks: [1, 2, 3].map((order) => ({
      order,
      workouts: [
        {
          order: 1,
          name: "A",
          exercises: [
            {
              order: 1,
              exerciseName: "Barbell Squat",
              exerciseId: SQUAT_ID,
              userExerciseId: null,
              targetSets: 3,
              perSide: null,
              blockWorkoutSets: plannedSets(3, order === 1 ? 100 : null),
            },
            {
              order: 2,
              exerciseName: "Bulgarian Split Squat",
              exerciseId: null,
              userExerciseId: BSS_USER_ID,
              targetSets: 2,
              perSide: true,
              blockWorkoutSets: [],
            },
          ],
        },
        {
          order: 2,
          name: "B",
          exercises: [
            {
              order: 1,
              exerciseName: "Barbell Bench Press - Medium Grip",
              exerciseId: BENCH_ID,
              userExerciseId: null,
              targetSets: 3,
              perSide: null,
              blockWorkoutSets: [],
            },
          ],
        },
      ],
    })),
  };
}

let seId = 100;
function sessionExercise(exerciseName, exerciseId, userExerciseId, plan) {
  seId += 1;
  return { id: seId, exerciseName, exerciseId, userExerciseId, plan };
}

function snapshot(n, weight) {
  return {
    v: 1,
    effort: null,
    effortCap: false,
    sets: plannedSets(n, weight).map(({ order, ...s }) => s),
  };
}

function set(order, se, weight, reps, side = null) {
  return {
    order,
    weight,
    reps,
    rir: null,
    rpe: null,
    durationSec: null,
    side,
    sessionExercise: se,
  };
}

function session({ id, runId = RUN.id, week, workout, day, completed = true, sets }) {
  const performedAt = new Date(`2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`);
  return {
    id,
    blockRunId: runId,
    blockWeekOrder: week,
    blockWorkoutOrder: workout,
    performedAt,
    completedAt: completed ? performedAt : null,
    sets,
  };
}

function dayA(id, week, day, squatWeights, bss, planWeight) {
  const squat = sessionExercise("Barbell Squat", SQUAT_ID, null, snapshot(3, planWeight));
  const split = sessionExercise("Bulgarian Split Squat", null, BSS_USER_ID, snapshot(2, null));
  return session({
    id,
    week,
    workout: 1,
    day,
    sets: [
      ...squatWeights.map(([w, r], i) => set(i + 1, squat, w, r)),
      set(4, split, bss.L, 8, "L"),
      set(5, split, bss.R, 8, "R"),
    ],
  });
}

function fixtureSessions() {
  const bench1 = sessionExercise("Barbell Bench Press - Medium Grip", BENCH_ID, null, null);
  const bench2 = sessionExercise("Barbell Bench Press - Medium Grip", BENCH_ID, null, null);
  const benchOther = sessionExercise("Barbell Bench Press - Medium Grip", BENCH_ID, null, null);
  return [
    dayA(1, 1, 2, [[100, 5], [100, 5], [100, 5]], { L: 50, R: 55 }, 100),
    session({
      id: 2,
      week: 1,
      workout: 2,
      day: 4,
      sets: [1, 2, 3].map((o) => set(o, bench1, 80, 8)),
    }),
    dayA(3, 2, 9, [[110, 5], [110, 5], [110, 3]], { L: 55, R: 60 }, null),
    // Week 2 day B: in progress, one set logged and one empty row.
    session({
      id: 4,
      week: 2,
      workout: 2,
      day: 11,
      completed: false,
      sets: [set(1, bench2, 85, 8), set(2, bench2, null, null)],
    }),
    // ANOTHER run's session passed in by mistake - must be ignored.
    session({
      id: 5,
      runId: 99,
      week: 2,
      workout: 2,
      day: 12,
      sets: [1, 2, 3].map((o) => set(o, benchOther, 200, 8)),
    }),
  ];
}

function build(overrides = {}) {
  return buildBlockSummary({
    run: RUN,
    template: threeWeekTemplate(),
    sessions: fixtureSessions(),
    userIndex,
    offBlockCount: 2,
    now: NOW,
    ...overrides,
  });
}

describe("buildBlockSummary", () => {
  test("run header: weeks total and current week from the highest logged week", () => {
    expect(build().run).toEqual({
      id: 10,
      name: "Strength 3",
      startedAt: "2026-11-02T00:00:00.000Z",
      endedAt: null,
      weeksTotal: 3,
      currentWeek: 2,
    });
  });

  test("week 2 half logged: exact logged sets per week and days done", () => {
    const out = build();
    expect(out.weeks).toEqual([
      { week: 1, plannedSets: 8, loggedSets: 7 },
      { week: 2, plannedSets: 8, loggedSets: 5 },
      { week: 3, plannedSets: 8, loggedSets: 0 },
    ]);
    expect(out.progress).toEqual({
      daysDone: 3,
      daysTotal: 6,
      thisWeek: { done: 1, total: 2 },
    });
  });

  test("per-side lift: left / right tops per week and perSide true", () => {
    const bss = build().lifts.find((l) => l.key === `user:${BSS_USER_ID}`);
    expect(bss.name).toBe("Bulgarian Split Squat");
    expect(bss.perSide).toBe(true);
    expect(bss.weeks[0]).toEqual({
      week: 1,
      top: { weight: 55, reps: 8 },
      left: { weight: 50, reps: 8 },
      right: { weight: 55, reps: 8 },
      planned: null,
      plannedTop: null,
      actualValue: 69.67,
      plannedValue: null,
      predicted: null,
    });
    expect(bss.weeks[1]).toEqual({
      week: 2,
      top: { weight: 60, reps: 8 },
      left: { weight: 55, reps: 8 },
      right: { weight: 60, reps: 8 },
      planned: null,
      plannedTop: null,
      actualValue: 76,
      plannedValue: null,
      predicted: null,
    });
    expect(bss.weeks[2]).toEqual({
      week: 3,
      top: null,
      left: null,
      right: null,
      planned: null,
      plannedTop: null,
      actualValue: null,
      plannedValue: null,
      predicted: null,
    });
  });

  test("planned weight on week 1 only -> planned null on week 2; non per-side lift has null sides", () => {
    const squat = build().lifts.find((l) => l.key === SQUAT_ID);
    expect(squat.perSide).toBe(false);
    expect(squat.weeks[0]).toEqual({
      week: 1,
      top: { weight: 100, reps: 5 },
      left: null,
      right: null,
      planned: 100,
      plannedTop: { weight: 100, reps: 5 },
      actualValue: 116.67,
      plannedValue: 116.67,
      predicted: null,
    });
    expect(squat.weeks[1].planned).toBeNull();
    expect(squat.weeks[1].top).toEqual({ weight: 110, reps: 5 });
  });

  test("e1rm delta from the first to the latest week with a top set", () => {
    const squat = build().lifts.find((l) => l.key === SQUAT_ID);
    // Epley: 100 * (1 + 5/30) = 116.67; 110 * (1 + 5/30) = 128.33.
    expect(squat.e1rm).toEqual({ first: 116.67, latest: 128.33, delta: 11.67 });
  });

  test("lifts come in template order, one per lift", () => {
    expect(build().lifts.map((l) => l.key)).toEqual([
      SQUAT_ID,
      `user:${BSS_USER_ID}`,
      BENCH_ID,
    ]);
  });

  test("a session from another run is ignored everywhere", () => {
    const out = build();
    const bench = out.lifts.find((l) => l.key === BENCH_ID);
    expect(bench.weeks[1].top).toEqual({ weight: 85, reps: 8 });
    expect(out.weeks[1].loggedSets).toBe(5);
    const fidelityBench = out.onPlan.fidelity.find((r) => r.exerciseId === BENCH_ID);
    expect(fidelityBench).toBeUndefined();

    const onlyOther = build({ sessions: fixtureSessions().filter((s) => s.blockRunId === 99) });
    expect(onlyOther.weeks.map((w) => w.loggedSets)).toEqual([0, 0, 0]);
    expect(onlyOther.progress.daysDone).toBe(0);
    expect(onlyOther.run.currentWeek).toBe(1);
  });

  test("onPlan: fidelity over the run's sessions plus onPlanPct over past/current weeks", () => {
    const out = build();
    // Weeks 1-2 reached: (7 + 5) / (8 + 8) = 75%. A left and a right are one set.
    expect(out.onPlan.onPlanPct).toBe(75);
    const squat = out.onPlan.fidelity.find((r) => r.exerciseId === SQUAT_ID);
    expect(squat.sessions).toBe(2);
    expect(squat.loadAdherence).toBe(1);
    expect(squat.volumeAdherence).toBe(1);
  });

  test("onPlanPct null before any planned week is reached", () => {
    const template = threeWeekTemplate();
    // Week 1 has nothing planned (no rows, no targetSets); weeks 2-3 do.
    for (const workout of template.weeks[0].workouts) {
      for (const ex of workout.exercises) {
        ex.blockWorkoutSets = [];
        ex.targetSets = null;
      }
    }
    const out = build({ template, sessions: [] });
    expect(out.run.currentWeek).toBe(1);
    expect(out.weeks[0].plannedSets).toBe(0);
    expect(out.onPlan.onPlanPct).toBeNull();

    // Planned week reached with nothing logged is 0, not null.
    expect(build({ sessions: [] }).onPlan.onPlanPct).toBe(0);
  });

  test("offBlockWorkouts passes the loader's count through", () => {
    expect(build().offBlockWorkouts).toBe(2);
  });
});

describe("buildBlockSummary - days, metric, forecast and outlook", () => {
  const at = (iso) => new Date(iso);

  function template(weeksSpec) {
    // weeksSpec: array of weeks, each an array of days, each an array of
    // planned rows { weight, reps, durationSec }.
    return {
      name: "T",
      weeks: weeksSpec.map((days, w) => ({
        order: w + 1,
        workouts: days.map((rows, d) => ({
          order: d + 1,
          name: `D${d + 1}`,
          exercises: [
            {
              order: 1,
              exerciseName: "Barbell Squat",
              exerciseId: SQUAT_ID,
              blockWorkoutSets: rows.map((r, i) => ({ order: i + 1, ...r })),
            },
          ],
        })),
      })),
    };
  }

  function squatSession(id, week, workout, iso, weight, reps, completed = true) {
    const se = sessionExercise("Barbell Squat", SQUAT_ID, null, null);
    return {
      id,
      blockRunId: RUN.id,
      blockWeekOrder: week,
      blockWorkoutOrder: workout,
      performedAt: at(iso),
      completedAt: completed ? at(iso) : null,
      sets: weight == null ? [] : [set(1, se, weight, reps)],
    };
  }

  const row = (weight, reps = 5) => ({ weight, reps, durationSec: null });
  const fourWeeks = (n = 2) =>
    template(
      [100, 102, 104, 106].map((w) => Array.from({ length: n }, () => [row(w)]))
    );

  function assertFinite(value) {
    if (typeof value === "number") expect(Number.isFinite(value)).toBe(true);
    else if (value && typeof value === "object") {
      Object.values(value).forEach(assertFinite);
    }
  }

  test("days: done, open, skipped, next and upcoming; completed session preferred", () => {
    const out = build({
      template: fourWeeks(2),
      sessions: [
        squatSession(1, 1, 1, "2026-11-02T10:00:00.000Z", 100, 5),
        squatSession(2, 1, 1, "2026-11-03T10:00:00.000Z", 100, 5, false),
        squatSession(3, 2, 1, "2026-11-09T10:00:00.000Z", 100, 5),
        squatSession(4, 2, 2, "2026-11-10T10:00:00.000Z", null, null, false),
      ],
    });
    expect(out.days.map((d) => d.status)).toEqual([
      "done",
      "skipped",
      "done",
      "open",
      "next",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
    expect(out.days[0]).toEqual({
      week: 1,
      day: 1,
      name: "D1",
      status: "done",
      performedAt: "2026-11-02T10:00:00.000Z",
      plannedSets: 1,
      loggedSets: 2,
    });
    expect(out.days[4].performedAt).toBeNull();
  });

  test("ended run: no forecast, reason ended, undone days skipped", () => {
    const out = build({
      run: { ...RUN, endedAt: at("2026-11-12T00:00:00.000Z") },
      template: fourWeeks(1),
      sessions: [
        squatSession(1, 1, 1, "2026-11-02T10:00:00.000Z", 101, 5),
        squatSession(2, 2, 1, "2026-11-09T10:00:00.000Z", 103, 5),
      ],
    });
    const [lift] = out.lifts;
    expect(lift.forecast).toBeNull();
    expect(lift.forecastReason).toBe("ended");
    expect(lift.status).toBe("on");
    expect(out.days.map((d) => d.status)).toEqual(["done", "done", "skipped", "skipped"]);
    expect(out.outlook.finish).toBeNull();
  });

  test("lift forecast, predicted cells and outlook roll up", () => {
    const out = build({
      template: template([100, 100, 100, 100].map((w) => [[row(w)]])),
      sessions: [100, 100, 103, 100].map((w, i) =>
        squatSession(i + 1, i + 1, 1, `2026-11-0${i + 2}T10:00:00.000Z`, w, 5)
      ),
    });
    const [lift] = out.lifts;
    expect(lift.metric).toBe("e1rm");
    expect(lift.weeks.map((w) => w.predicted != null)).toEqual([false, false, true, true]);
    expect(lift.weeks[2].predicted).toEqual({ value: 116.67, low: 114.33, high: 119 });
    expect(lift.accuracy).toEqual({ calls: 2, inRange: 1, meanErrorPct: 1.5 });
    expect(lift.forecast).toBeNull();
    expect(lift.forecastReason).toBe("complete");
    expect(out.outlook).toEqual({
      ahead: 0,
      on: 1,
      behind: 0,
      accuracy: { calls: 2, inRange: 1, meanErrorPct: 1.5 },
      finish: null,
    });
  });

  test("metric: 15 reps falls to weight, 5s stay e1rm, no tops is weight", () => {
    const metricFor = (reps, sessions = []) =>
      build({ template: template([[[row(100, reps)]]]), sessions }).lifts[0];
    const high = metricFor(15, [
      squatSession(1, 1, 1, "2026-11-02T10:00:00.000Z", 100, 15),
    ]);
    expect(high.metric).toBe("weight");
    expect(high.weeks[0].actualValue).toBe(100);
    expect(high.weeks[0].plannedValue).toBe(100);
    expect(metricFor(5).metric).toBe("e1rm");
    expect(metricFor(null).metric).toBe("weight");
    expect(build({ template: template([[[]]]), sessions: [] }).lifts[0].metric).toBe(
      "weight"
    );
  });

  test("plannedTop: heaviest weight, tie to higher reps, timed and zero ignored", () => {
    const [lift] = build({
      template: template([
        [
          [
            row(100, 3),
            row(100, 6),
            row(0, 20),
            { weight: 200, reps: null, durationSec: 30 },
          ],
        ],
      ]),
      sessions: [],
    }).lifts;
    expect(lift.weeks[0].plannedTop).toEqual({ weight: 100, reps: 6 });
    expect(lift.weeks[0].planned).toBe(200);
  });

  test("finish: pace of the done days projects the remaining ones", () => {
    const sessions = [
      squatSession(1, 1, 1, "2026-11-02T10:00:00.000Z", 100, 5),
      squatSession(2, 1, 2, "2026-11-05T10:00:00.000Z", 100, 5),
    ];
    const finishAt = (now) =>
      build({ template: fourWeeks(2), sessions, now: at(now) }).outlook.finish;
    expect(finishAt("2026-11-06T10:00:00.000Z")).toEqual({
      date: "2026-11-23T10:00:00.000Z",
      plannedEnd: "2026-11-30T00:00:00.000Z",
    });
    expect(finishAt("2026-11-28T10:00:00.000Z")).toBeNull();
  });

  test("no NaN or Infinity: empty template, zero weight, no sessions", () => {
    assertFinite(build({ template: { name: "Empty", weeks: [] }, sessions: [] }));
    assertFinite(
      build({
        template: template([[[row(0)]], [[row(0)]], [[row(0)]], [[row(0)]]]),
        sessions: [1, 2, 3].map((w) =>
          squatSession(w, w, 1, `2026-11-0${w}T10:00:00.000Z`, 0, 5)
        ),
      })
    );
    assertFinite(build({ sessions: [] }));
  });
});

describe("a heavy and a light day in one week", () => {
  const bench = (order, weight) => ({
    order,
    name: `Day ${order}`,
    exercises: [
      {
        order: 1,
        exerciseName: "Barbell Bench Press - Medium Grip",
        exerciseId: BENCH_ID,
        userExerciseId: null,
        targetSets: 1,
        perSide: null,
        blockWorkoutSets: plannedSets(1, weight),
      },
    ],
  });
  const template = {
    id: 2,
    name: "Light / heavy",
    weeks: [1, 2].map((order) => ({ order, workouts: [bench(1, 185), bench(2, 225)] })),
  };
  let id = 900;
  const session = (week, day, weight, done = true) => {
    id += 1;
    const at = new Date(Date.UTC(2026, 10, 2 + (week - 1) * 7 + day));
    return {
      id,
      blockRunId: RUN.id,
      blockWeekOrder: week,
      blockWorkoutOrder: day,
      performedAt: at,
      completedAt: done ? at : null,
      sets: [
        {
          order: 1, weight, reps: 5, rir: null, rpe: null, durationSec: null, side: null,
          sessionExercise: sessionExercise("Barbell Bench Press - Medium Grip", BENCH_ID, null, null),
        },
      ],
    };
  };
  const lift = (sessions, run = RUN) =>
    buildBlockSummary({ run, template, sessions, userIndex, now: NOW }).lifts[0];

  test("light day done as planned, heavy day to come: on plan, not behind", () => {
    expect(lift([session(1, 1, 185)])).toMatchObject({ pace: 0, status: "on" });
  });

  test("a light day that was missed by a lot still reads behind", () => {
    expect(lift([session(1, 1, 165)]).status).toBe("behind");
  });

  test("heavy day started but not finished does not read ahead", () => {
    expect(lift([session(1, 1, 185), session(1, 2, 225, false)])).toMatchObject({ pace: 0, status: "on" });
  });

  test("the whole week counts once it is in, and a skipped heavy day counts too", () => {
    expect(lift([session(1, 1, 185), session(1, 2, 205)]).status).toBe("behind");
    expect(lift([session(1, 1, 185), session(2, 1, 185)]).status).toBe("behind");
  });

  test("a block stopped after the light day is not behind on the heavy one", () => {
    expect(lift([session(1, 1, 185)], { ...RUN, endedAt: NOW })).toMatchObject({ pace: 0, status: "on" });
  });
});
