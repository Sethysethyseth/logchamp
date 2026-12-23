jest.mock("../../src/lib/prisma", () => ({
  workoutSession: { findMany: jest.fn(), count: jest.fn() },
  userExercise: { findMany: jest.fn() },
  blockRun: { findMany: jest.fn(), findFirst: jest.fn() },
}));

const prisma = require("../../src/lib/prisma");
const {
  sessionScopeWhere,
  fetchAllTimeEnrichedSets,
  loadSummary,
  loadExerciseDetail,
  loadExerciseRoster,
  loadBlockRuns,
  loadRecentSessions,
} = require("../../src/ai/analyticsAccess");
const {
  getSummary,
  getExerciseIndex,
  getExerciseDetail,
} = require("../../src/controllers/analyticsController");

const BENCH_ID = "Barbell_Bench_Press_-_Medium_Grip";
const from = new Date("2026-06-01T00:00:00Z");
const to = new Date("2026-06-15T00:00:00Z");

beforeEach(() => {
  jest.resetAllMocks();
  prisma.workoutSession.findMany.mockResolvedValue([]);
  prisma.workoutSession.count.mockResolvedValue(0);
  prisma.userExercise.findMany.mockResolvedValue([]);
  prisma.blockRun.findMany.mockResolvedValue([]);
});

const sessionWheres = () =>
  prisma.workoutSession.findMany.mock.calls.map(([query]) => query.where);

function fakeRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

describe("sessionScopeWhere", () => {
  test("regular leaves block workouts out; all does not filter", () => {
    expect(sessionScopeWhere("u", "regular")).toEqual({
      userId: "u",
      blockWeekOrder: null,
    });
    expect(sessionScopeWhere("u")).toEqual({ userId: "u" });
    expect(sessionScopeWhere("u", "all")).toEqual({ userId: "u" });
  });
});

describe("scoped loaders", () => {
  test("fetch and roster build their where from the scope", async () => {
    await fetchAllTimeEnrichedSets("u");
    await loadExerciseRoster("u", { scope: "regular" });
    expect(sessionWheres()).toEqual([
      { userId: "u" },
      { userId: "u", blockWeekOrder: null },
    ]);
  });

  test.each(["all", "regular"])(
    "loadSummary adds scope and blockWorkouts to meta (%s)",
    async (scope) => {
      prisma.workoutSession.count.mockResolvedValue(3);

      const summary = await loadSummary("u", { from, to, scope });

      expect(summary.meta.scope).toBe(scope);
      expect(summary.meta.blockWorkouts).toBe(3);
      expect(sessionWheres()[0]).toEqual({
        ...sessionScopeWhere("u", scope),
        performedAt: { gte: from, lte: to },
      });
      // The all-time read behind PRs is never narrowed.
      expect(sessionWheres()[1]).toEqual({ userId: "u" });
      expect(prisma.workoutSession.count).toHaveBeenCalledWith({
        where: {
          userId: "u",
          blockWeekOrder: { not: null },
          performedAt: { gte: from, lte: to },
          sets: { some: {} },
        },
      });
    }
  );

  test("loadExerciseDetail takes records from all training in regular scope", async () => {
    const session = (day, weight) => ({
      performedAt: new Date(`2026-06-0${day}T10:00:00Z`),
      sets: [
        {
          weight,
          reps: 5,
          order: 1,
          sessionExercise: { exerciseName: null, exerciseId: BENCH_ID },
        },
      ],
    });
    const a = session(1, 100);
    const b = session(2, 120);
    const c = session(3, 110);
    prisma.workoutSession.findMany.mockImplementation(async ({ where }) =>
      "blockWeekOrder" in where ? [a, c] : [a, b, c]
    );

    const detail = await loadExerciseDetail("u", {
      exerciseId: BENCH_ID,
      scope: "regular",
    });

    expect(detail.personalRecords.weightPR.value).toBe(120);
    expect(detail.topSet.weight).toBe(110);
  });

  test("loadBlockRuns counts the user's own completed sessions", async () => {
    const run = {
      id: 1,
      startedAt: from,
      endedAt: null,
      blockTemplate: { name: "Peak", _count: { weeks: 4 } },
    };
    prisma.blockRun.findMany.mockResolvedValue([
      { ...run, sessions: [{ performedAt: to }, { performedAt: from }] },
      { ...run, id: 2, sessions: [] },
    ]);

    const { runs } = await loadBlockRuns("u");

    expect(runs[0]).toEqual(
      expect.objectContaining({
        workoutsDone: 2,
        lastWorkoutAt: to.toISOString(),
      })
    );
    expect(runs[1]).toEqual(
      expect.objectContaining({ workoutsDone: 0, lastWorkoutAt: null })
    );
    expect(
      prisma.blockRun.findMany.mock.calls[0][0].include.sessions.where
    ).toEqual({ userId: "u", completedAt: { not: null } });
  });

  test("loadRecentSessions marks block workouts, deleted blocks included", async () => {
    const row = {
      performedAt: from,
      name: "x",
      _count: { sets: 1, sessionExercises: 1 },
      blockWeekOrder: null,
      blockWorkoutOrder: null,
      blockRun: null,
    };
    prisma.workoutSession.findMany.mockResolvedValue([
      row,
      {
        ...row,
        blockWeekOrder: 2,
        blockWorkoutOrder: 1,
        blockRun: { blockTemplate: { name: "Peak" } },
      },
      { ...row, blockWeekOrder: 3, blockWorkoutOrder: 2 },
    ]);

    const { sessions } = await loadRecentSessions("u");

    expect(sessions.map((s) => s.block)).toEqual([
      null,
      { name: "Peak", week: 2, day: 1 },
      { name: null, week: 3, day: 2 },
    ]);
  });
});

describe("controller ?scope=", () => {
  const routes = [
    ["summary", getSummary, { from: "2026-06-01", to: "2026-06-15" }],
    ["exercise index", getExerciseIndex, {}],
    ["exercise detail", getExerciseDetail, { exerciseId: BENCH_ID }],
  ];

  test.each(routes)("%s rejects an unknown scope", async (_, handler, query) => {
    const res = fakeRes();
    await handler(
      { authUserId: "u", query: { ...query, scope: "block" } },
      res,
      jest.fn()
    );

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      error: "scope must be all or regular",
    });
    expect(prisma.workoutSession.findMany).not.toHaveBeenCalled();
  });

  test.each(routes)(
    "%s passes regular through and treats empty as all",
    async (_, handler, query) => {
      const next = jest.fn();
      await handler(
        { authUserId: "u", query: { ...query, scope: "regular" } },
        fakeRes(),
        next
      );
      expect(sessionWheres()[0]).toEqual(
        expect.objectContaining({ userId: "u", blockWeekOrder: null })
      );

      prisma.workoutSession.findMany.mockClear();
      await handler(
        { authUserId: "u", query: { ...query, scope: "" } },
        fakeRes(),
        next
      );
      expect(sessionWheres()[0]).not.toHaveProperty("blockWeekOrder");
      expect(next).not.toHaveBeenCalled();
    }
  );
});
