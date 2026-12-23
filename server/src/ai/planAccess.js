/**
 * The ONLY place an assistant reads what the user plans to do: saved workouts,
 * blocks, and the next day of the block they are running. Read-only.
 *
 * Opt-in per user (AiConsent.plansAllowedAt), off by default; the same switch
 * covers notes. Isolation doctrine matches analyticsAccess.js: userId comes
 * from the caller (MCP closure), and every query is filtered by it. Another
 * user's plan looks the same as one that does not exist.
 *
 * Plans come back in Block Format v1, the shape the draft tools take, so an
 * assistant can change one and send it back as a draft.
 */

const prismaDefault = require("../lib/prisma");
const { plansAllowed } = require("./consent");
const { blockWeekInclude } = require("../blocks/blockTemplateStore");
const { blockTreeToFormat } = require("../blocks/blockFormatMapping");
const { computeRunProgress } = require("../blocks/blockRunLogic");
const { estimatePayloadSize, MAX_TOOL_PAYLOAD_CHARS } = require("./toolPayloads");

const MAX_INT4 = 2147483647;
const isId = (n) => Number.isInteger(n) && n > 0 && n <= MAX_INT4;
const iso = (d) => (d ? new Date(d).toISOString() : null);

async function accessAllowed(prisma, userId) {
  return plansAllowed(await prisma.aiConsent.findUnique({ where: { userId } }));
}

/** One day's exercises in the block format. */
function dayToFormat(tree, weekOrder, workoutOrder, unit) {
  const week = (tree.weeks || []).find((w) => w.order === weekOrder);
  const workout = (week?.workouts || []).find((w) => w.order === workoutOrder);
  if (!workout) return null;
  const format = blockTreeToFormat({ ...tree, weeks: [{ ...week, workouts: [workout] }] }, { unit });
  return { effort: format.effort, ...format.weeks[0].days[0] };
}

/** Headers of everything saved, and what is up next in the running block. */
async function loadPlans(userId, { unit } = {}, { prisma = prismaDefault } = {}) {
  if (!(await accessAllowed(prisma, userId))) return { error: "plans_off" };
  const [workouts, blocks, run] = await Promise.all([
    prisma.workoutTemplate.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        isDraft: true,
        updatedAt: true,
        exercises: { orderBy: { order: "asc" }, select: { exerciseName: true } },
      },
    }),
    prisma.blockTemplate.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, isDraft: true, updatedAt: true, _count: { select: { weeks: true } } },
    }),
    prisma.blockRun.findFirst({
      where: { userId, endedAt: null },
      orderBy: { startedAt: "desc" },
      include: {
        blockTemplate: { include: { weeks: blockWeekInclude } },
        sessions: {
          where: { userId },
          select: { id: true, blockWeekOrder: true, blockWorkoutOrder: true, completedAt: true },
        },
      },
    }),
  ]);

  let running = null;
  if (run) {
    const next = computeRunProgress(run.blockTemplate, run.sessions).nextDay;
    running = {
      blockId: run.blockTemplateId,
      blockRunId: run.id,
      name: run.blockTemplate.name,
      nextUp: next && {
        week: next.weekOrder,
        day: next.workoutOrder,
        ...dayToFormat(run.blockTemplate, next.weekOrder, next.workoutOrder, unit),
      },
    };
  }

  return {
    running,
    savedWorkouts: workouts.map((w) => ({
      savedWorkoutId: w.id,
      name: w.name,
      draft: w.isDraft,
      exercises: w.exercises.map((e) => e.exerciseName),
      updatedAt: iso(w.updatedAt),
    })),
    blocks: blocks.map((b) => ({
      blockId: b.id,
      name: b.name,
      draft: b.isDraft,
      weeks: b._count.weeks,
      updatedAt: iso(b.updatedAt),
    })),
  };
}

/** A whole block, or one week of it. */
async function loadBlockPlan(userId, { blockId, week, unit }, { prisma = prismaDefault } = {}) {
  if (!(await accessAllowed(prisma, userId))) return { error: "plans_off" };
  if (!isId(blockId)) return { error: "plan_not_found" };
  const tree = await prisma.blockTemplate.findFirst({
    where: { id: blockId, userId },
    include: { weeks: blockWeekInclude },
  });
  if (!tree) return { error: "plan_not_found" };
  const weeksTotal = tree.weeks.length;
  const weeks = week == null ? tree.weeks : tree.weeks.filter((w) => w.order === week);
  if (week != null && weeks.length === 0) return { error: "week_not_found", weeksTotal };
  const result = {
    blockId: tree.id,
    draft: tree.isDraft,
    weeksTotal,
    ...(week != null && { week }),
    // A draft's weights stay in the unit the assistant wrote until it is saved.
    block: blockTreeToFormat({ ...tree, weeks }, { unit: (tree.isDraft && tree.sourceUnit) || unit }),
  };
  // Leave room for the account lines every answer carries.
  if (week == null && estimatePayloadSize(result) > MAX_TOOL_PAYLOAD_CHARS - 2000) {
    return { error: "plan_too_long", weeksTotal };
  }
  return result;
}

async function loadSavedWorkout(userId, { savedWorkoutId, unit }, { prisma = prismaDefault } = {}) {
  if (!(await accessAllowed(prisma, userId))) return { error: "plans_off" };
  if (!isId(savedWorkoutId)) return { error: "plan_not_found" };
  const row = await prisma.workoutTemplate.findFirst({
    where: { id: savedWorkoutId, userId },
    include: {
      exercises: {
        orderBy: { order: "asc" },
        include: { templateSets: { orderBy: { order: "asc" } } },
      },
    },
  });
  if (!row) return { error: "plan_not_found" };
  const { effort, weeks } = blockTreeToFormat({
    name: row.name,
    useRPE: row.useRPE,
    useRIR: row.useRIR,
    weeks: [
      {
        order: 1,
        workouts: [
          { order: 1, name: row.name, exercises: row.exercises.map((e) => ({ ...e, sets: e.templateSets })) },
        ],
      },
    ],
  });
  return {
    savedWorkoutId: row.id,
    draft: row.isDraft,
    workout: {
      name: row.name,
      ...(row.description && { description: row.description }),
      ...(unit && { unit }),
      effort,
      exercises: weeks[0].days[0].exercises,
    },
  };
}

module.exports = { loadPlans, loadBlockPlan, loadSavedWorkout };
