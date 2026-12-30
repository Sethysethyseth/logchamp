const prisma = require("../lib/prisma");
const {
  enrichSet,
  buildSummary,
  buildExerciseIndex,
  buildExerciseDetail,
} = require("../analytics");
const { buildUserExerciseIndex } = require("../analytics/userExercises");
const { buildBlockSummary } = require("../analytics/blockSummary");
const { blockWeekInclude } = require("../blocks/blockTemplateStore");

// Matches client ExercisesView: active = trained within trailing 8 weeks.
const ACTIVE_WINDOW_DAYS = 8 * 7;

// Shared set-include shape for the exercise index/detail queries (identity
// fields only - no template plan data, which only the summary needs).
const EXERCISE_SET_INCLUDE = {
  sets: {
    include: {
      sessionExercise: {
        select: { exerciseName: true, exerciseId: true, userExerciseId: true },
      },
      templateExercise: {
        select: { exerciseName: true, exerciseId: true, userExerciseId: true },
      },
    },
  },
};

/**
 * The one place a scoped session where-clause is built, so user isolation
 * stays here. A BLOCK workout is one with a non-null blockWeekOrder (not
 * blockRunId, which goes null when a block is deleted). scope "regular"
 * leaves block workouts out; anything else is all of the user's training.
 */
function sessionScopeWhere(userId, scope = "all") {
  if (scope === "regular") return { userId, blockWeekOrder: null };
  return { userId };
}

/**
 * All-time enriched sets for one user. Cross-user isolation happens here
 * and only here (same doctrine as getSummary): every set is reached
 * exclusively through a session where-clause scoped by `userId`.
 */
async function fetchAllTimeEnrichedSets(userId, { scope = "all" } = {}) {
  const [sessions, userExerciseRows] = await Promise.all([
    prisma.workoutSession.findMany({
      where: sessionScopeWhere(userId, scope),
      include: EXERCISE_SET_INCLUDE,
    }),
    prisma.userExercise.findMany({ where: { userId } }),
  ]);

  const userIndex = buildUserExerciseIndex(userExerciseRows);
  const enriched = [];
  for (const session of sessions) {
    for (const set of session.sets) {
      enriched.push(
        enrichSet(
          {
            performedAt: session.performedAt,
            exerciseName:
              set.sessionExercise?.exerciseName ??
              set.templateExercise?.exerciseName ??
              null,
            exerciseId:
              set.sessionExercise?.exerciseId ??
              set.templateExercise?.exerciseId ??
              null,
            userExerciseId:
              set.sessionExercise?.userExerciseId ??
              set.templateExercise?.userExerciseId ??
              null,
            weight: set.weight,
            reps: set.reps,
            rir: set.rir,
            rpe: set.rpe,
            durationSec: set.durationSec,
            drops: set.drops,
            side: set.side,
            order: set.order,
          },
          userIndex
        )
      );
    }
  }
  return enriched;
}

/**
 * Same Prisma query + buildSummary path the Analytics screen uses.
 * `from` / `to` must already be validated Date instances.
 */
async function loadSummary(userId, { from, to, scope = "all" }) {
  const [sessions, userExerciseRows, blockWorkouts] = await Promise.all([
    prisma.workoutSession.findMany({
      where: {
        ...sessionScopeWhere(userId, scope),
        performedAt: {
          gte: from,
          lte: to,
        },
      },
      include: {
        sets: {
          include: {
            sessionExercise: {
              select: {
                id: true,
                exerciseName: true,
                exerciseId: true,
                userExerciseId: true,
                templateExerciseId: true,
                plan: true,
                templateExercise: {
                  select: {
                    id: true,
                    templateSets: {
                      select: {
                        order: true,
                        reps: true,
                        weight: true,
                        rir: true,
                        rpe: true,
                      },
                      orderBy: { order: "asc" },
                    },
                  },
                },
              },
            },
            templateExercise: {
              select: {
                id: true,
                exerciseName: true,
                exerciseId: true,
                userExerciseId: true,
                templateSets: {
                  select: {
                    order: true,
                    reps: true,
                    weight: true,
                    rir: true,
                    rpe: true,
                  },
                  orderBy: { order: "asc" },
                },
              },
            },
          },
        },
      },
    }),
    prisma.userExercise.findMany({
      where: { userId },
    }),
    // Counted in both scopes, so a regular view can say what it left out.
    prisma.workoutSession.count({
      where: {
        userId,
        blockWeekOrder: { not: null },
        performedAt: { gte: from, lte: to },
        sets: { some: {} },
      },
    }),
  ]);

  const userIndex = buildUserExerciseIndex(userExerciseRows);

  const enriched = [];
  // planKey -> planned sets (TemplateSet[]) or block plan snapshot
  // ({ v, effort, effortCap, sets }). Template path unchanged; block path
  // keys as `block:<sessionExerciseId>` from SessionExercise.plan.
  const planLookup = {};
  for (const session of sessions) {
    for (const set of session.sets) {
      const se = set.sessionExercise;
      const planSource =
        set.templateExercise ?? se?.templateExercise ?? null;
      let planKey = null;
      if (planSource && planSource.templateSets.length > 0) {
        planLookup[planSource.id] = planSource.templateSets;
        planKey = planSource.id;
      } else if (
        se &&
        se.plan &&
        Array.isArray(se.plan.sets) &&
        se.plan.sets.length > 0
      ) {
        planKey = `block:${se.id}`;
        planLookup[planKey] = se.plan;
      }
      enriched.push(
        enrichSet(
          {
            performedAt: session.performedAt,
            exerciseName:
              se?.exerciseName ??
              set.templateExercise?.exerciseName ??
              null,
            exerciseId:
              se?.exerciseId ??
              set.templateExercise?.exerciseId ??
              null,
            userExerciseId:
              se?.userExerciseId ??
              set.templateExercise?.userExerciseId ??
              null,
            weight: set.weight,
            reps: set.reps,
            rir: set.rir,
            rpe: set.rpe,
            durationSec: set.durationSec,
            drops: set.drops,
            order: set.order,
            side: set.side,
            templateExerciseId: planKey,
          },
          userIndex
        )
      );
    }
  }

  const allTimeEnriched = await fetchAllTimeEnrichedSets(userId);

  const summary = buildSummary(enriched, {
    from,
    to,
    planLookup,
    userExercises: userExerciseRows,
    allTimeEnrichedSets: allTimeEnriched,
    // Records are judged against all training; a narrowed scope only
    // narrows which of them are listed.
    prSessionTimes:
      scope === "regular"
        ? new Set(sessions.map((s) => s.performedAt.getTime()))
        : null,
  });
  return { ...summary, meta: { ...summary.meta, scope, blockWorkouts } };
}

/**
 * The authed user's block runs, newest first. Isolation: runs are reached
 * only through `where: { userId }`; the template name comes through the run.
 */
async function loadBlockRuns(userId) {
  const runs = await prisma.blockRun.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    include: {
      blockTemplate: {
        select: { name: true, _count: { select: { weeks: true } } },
      },
      sessions: {
        where: { userId, completedAt: { not: null } },
        select: { performedAt: true },
        orderBy: { performedAt: "desc" },
      },
    },
  });
  return {
    runs: runs.map((run) => ({
      id: run.id,
      name: run.blockTemplate.name,
      startedAt: run.startedAt.toISOString(),
      endedAt: run.endedAt ? run.endedAt.toISOString() : null,
      weeksTotal: run.blockTemplate._count.weeks,
      active: run.endedAt == null,
      workoutsDone: run.sessions.length,
      lastWorkoutAt: run.sessions[0]
        ? run.sessions[0].performedAt.toISOString()
        : null,
    })),
  };
}

/**
 * One run's block summary, or null when the run does not exist OR belongs
 * to another user - the caller cannot tell the two apart (never leak
 * existence). Cross-user isolation happens here and only here (same
 * doctrine as loadSummary): the run is fetched with `where: { id, userId }`,
 * the template only through that run, and every session and set only
 * through `where: { userId, blockRunId }`.
 */
async function loadBlockSummary(userId, runId) {
  const run = await prisma.blockRun.findFirst({
    where: { id: runId, userId },
    include: {
      blockTemplate: { include: { weeks: blockWeekInclude } },
    },
  });
  if (!run) return null;

  const now = new Date();
  const [sessions, userExerciseRows, offBlockCount] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { userId, blockRunId: run.id },
      select: {
        id: true,
        blockRunId: true,
        blockWeekOrder: true,
        blockWorkoutOrder: true,
        performedAt: true,
        completedAt: true,
        sets: {
          select: {
            order: true,
            weight: true,
            reps: true,
            rir: true,
            rpe: true,
            durationSec: true,
            side: true,
            sessionExercise: {
              select: {
                id: true,
                exerciseName: true,
                exerciseId: true,
                userExerciseId: true,
                plan: true,
              },
            },
          },
        },
      },
    }),
    prisma.userExercise.findMany({ where: { userId } }),
    prisma.workoutSession.count({
      where: {
        userId,
        blockWeekOrder: null,
        completedAt: { not: null },
        performedAt: { gte: run.startedAt, lte: run.endedAt ?? now },
      },
    }),
  ]);

  return buildBlockSummary({
    run,
    template: run.blockTemplate,
    sessions,
    userIndex: buildUserExerciseIndex(userExerciseRows),
    offBlockCount,
    now,
  });
}

/**
 * Same all-time enriched sets + buildExerciseDetail path as the controller.
 * Returns null when no logged sets match the identity.
 */
async function loadExerciseDetail(
  userId,
  { exerciseId, userExerciseId, from, to, scope = "all" }
) {
  const [enriched, recordSets] = await Promise.all([
    fetchAllTimeEnrichedSets(userId, { scope }),
    // Personal records are always judged against all training.
    scope === "regular" ? fetchAllTimeEnrichedSets(userId) : undefined,
  ]);
  return buildExerciseDetail(enriched, {
    exerciseId,
    userExerciseId,
    from,
    to,
    recordSets,
  });
}

/**
 * Roster from the same exercise index the Analytics Exercises tab uses,
 * sorted most-recently-trained first. activeOnly (default true) keeps the
 * trailing 8-week window the client uses for its "Active" lens.
 */
async function loadExerciseRoster(
  userId,
  { activeOnly = true, scope = "all" } = {}
) {
  const enriched = await fetchAllTimeEnrichedSets(userId, { scope });
  let exercises = buildExerciseIndex(enriched).slice();
  exercises.sort(
    (a, b) =>
      new Date(b.lastPerformed).getTime() - new Date(a.lastPerformed).getTime()
  );
  if (activeOnly) {
    const cutoffMs = Date.now() - ACTIVE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
    exercises = exercises.filter(
      (row) => new Date(row.lastPerformed).getTime() >= cutoffMs
    );
  }
  return { exercises };
}

/**
 * Session headers only - id, date, name, exercise count, set count. Never sets.
 * from / to (Dates, optional) narrow the window.
 */
async function loadRecentSessions(userId, { limit = 10, from, to } = {}) {
  const take = Math.min(Math.max(1, limit), 50);
  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId,
      ...((from || to) && {
        performedAt: { ...(from && { gte: from }), ...(to && { lte: to }) },
      }),
    },
    orderBy: { performedAt: "desc" },
    take,
    include: {
      workoutTemplate: {
        select: { name: true },
      },
      blockRun: {
        select: { blockTemplate: { select: { name: true } } },
      },
      _count: {
        select: {
          sets: true,
          sessionExercises: true,
        },
      },
    },
  });

  return {
    sessions: sessions.map((s) => ({
      workoutId: s.id,
      date: s.performedAt.toISOString(),
      name: s.name ?? s.workoutTemplate?.name ?? null,
      exerciseCount: s._count.sessionExercises,
      setCount: s._count.sets,
      block:
        s.blockWeekOrder == null
          ? null
          : {
              name: s.blockRun?.blockTemplate?.name ?? null,
              week: s.blockWeekOrder,
              day: s.blockWorkoutOrder,
            },
    })),
  };
}

module.exports = {
  sessionScopeWhere,
  fetchAllTimeEnrichedSets,
  loadSummary,
  loadBlockRuns,
  loadBlockSummary,
  loadExerciseDetail,
  loadExerciseRoster,
  loadRecentSessions,
  ACTIVE_WINDOW_DAYS,
};
