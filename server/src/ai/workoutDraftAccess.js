/**
 * The ONLY place the connector writes saved workouts. Create-only: a draft the
 * user reviews in the Library and saves, or discards. Same switch, limits and
 * isolation doctrine as blockDraftAccess.js.
 *
 * A workout is checked as a one-day block, so both drafts follow one set of
 * rules. Saved workouts hold less than block days do: rep ranges, rest, timed
 * sets and the like are written into the exercise's notes instead of dropped.
 */

const prismaDefault = require("../lib/prisma");
const { blockDraftsAllowed } = require("./consent");
const { validateBlockDraft, FORMAT_ID, FORMAT_VERSION } = require("../blocks/blockFormat");
const { formatToCreatePayload } = require("../blocks/blockFormatMapping");
const { normalizeExercisesArray } = require("../lib/templateExerciseNormalize");
const { stampExercisesArray } = require("../lib/exerciseIdentity");

const DAILY_LIMIT = 10;
const OPEN_DRAFT_LIMIT = 20;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RETURNED_ERRORS = 20;

/** "8-12", "30 sec"; one value when every set agrees, else one per set. */
function perSet(sets, text) {
  const all = sets.map(text);
  if (all.every((t) => t == null)) return null;
  return all.every((t) => t === all[0]) ? all[0] : all.map((t) => t ?? "-").join(" / ");
}

function notesFor(ex) {
  const reps = ex.sets.some((s) => s.repsMax != null)
    ? perSet(ex.sets, (s) => (s.repsMax != null ? `${s.reps}-${s.repsMax}` : (s.reps ?? null)))
    : null;
  const time = perSet(ex.sets, (s) => (s.durationSec != null ? `${s.durationSec} sec` : null));
  const extra = [
    reps && `Reps: ${reps}`,
    time && `Time: ${time}`,
    ex.restSec != null && `Rest: ${ex.restSec} sec`,
    ex.perSide === true && "Each side",
    ex.effortCap && "Effort is a limit, not a target",
  ].filter(Boolean);
  return [ex.notes, extra.join(". ")].filter(Boolean).join("\n") || undefined;
}

/**
 * @param {string} userId
 * @param {object} workout - { name, unit, effort?, description?, exercises }
 * @param {{ unit?: "lb"|"kg"|null }} [options] - the unit the user logs in;
 *   weights written in the other one are converted
 */
async function createWorkoutDraft(userId, workout, { unit = null } = {}, deps = {}) {
  const prisma = deps.prisma || prismaDefault;
  const now = deps.now ? deps.now() : new Date();

  if (!blockDraftsAllowed(await prisma.aiConsent.findUnique({ where: { userId } }))) {
    return { error: "drafts_off" };
  }
  if (workout?.unit !== "lb" && workout?.unit !== "kg") return { error: "unit_required" };

  const { name, description, effort, exercises } = workout;
  const checked = validateBlockDraft(
    {
      format: FORMAT_ID,
      version: FORMAT_VERSION,
      name,
      unit: workout.unit,
      ...(description !== undefined && { description }),
      ...(effort !== undefined && { effort }),
      weeks: [{ days: [{ name: "Workout", exercises }] }],
    },
    { targetUnit: unit || workout.unit }
  );
  if (!checked.ok) {
    return {
      error: "invalid_workout",
      errors: checked.errors
        .slice(0, MAX_RETURNED_ERRORS)
        .map((e) => ({ ...e, path: e.path.replace(/^weeks\[0\]\.days\[0\]\./, "") })),
    };
  }

  const mine = { userId, source: "connector" };
  const [today, open] = await Promise.all([
    prisma.workoutTemplate.count({ where: { ...mine, createdAt: { gte: new Date(now.getTime() - DAY_MS) } } }),
    prisma.workoutTemplate.count({ where: { ...mine, isDraft: true } }),
  ]);
  if (today >= DAILY_LIMIT) return { error: "daily_limit" };
  if (open >= OPEN_DRAFT_LIMIT) return { error: "too_many_drafts" };

  const { block, stats } = checked;
  const day = block.weeks[0].days[0];
  day.exercises = day.exercises.map((ex) => ({ ...ex, notes: notesFor(ex) }));
  const payload = formatToCreatePayload(block);
  const norm = normalizeExercisesArray(payload.weeks[0].workouts[0].exercises);
  if (!norm.ok) return { error: "create_failed", message: norm.error };

  const custom = await prisma.userExercise.findMany({ where: { userId } });
  const created = await prisma.workoutTemplate.create({
    data: {
      name: payload.name,
      description: payload.description,
      isPublic: false,
      isDraft: true,
      source: "connector",
      useRIR: payload.useRIR,
      useRPE: payload.useRPE,
      userId,
      exercises: { create: stampExercisesArray(norm.value, custom) },
    },
    include: { exercises: true },
  });

  return {
    savedWorkoutId: created.id,
    name: created.name,
    weightUnit: block.unit,
    stats: { exercises: stats.exercises, sets: stats.sets },
    unmatchedExercises: created.exercises
      .filter((e) => e.exerciseId == null && e.userExerciseId == null)
      .map((e) => e.exerciseName),
  };
}

module.exports = { createWorkoutDraft, DAILY_LIMIT, OPEN_DRAFT_LIMIT };
