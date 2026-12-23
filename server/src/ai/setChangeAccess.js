/**
 * The ONLY place an assistant reads or changes individual logged sets.
 *
 * Opt-in per user (AiConsent.setEditsAllowedAt), off by default. A fix takes
 * two calls: propose stores the exact before and after, apply writes that
 * stored change and nothing else. Every applied change can be undone, by the
 * assistant or in Profile -> AI access. Nothing here adds or deletes a set.
 *
 * Isolation doctrine matches analyticsAccess.js: userId comes from the caller
 * (MCP closure or signed-in request), never from model-supplied arguments, and
 * every read and write is filtered by it. Another user's id looks the same as
 * one that does not exist.
 */

const prismaDefault = require("../lib/prisma");
const { setEditsAllowed, plansAllowed } = require("./consent");
const { validateOptionalNonNegDecimal } = require("../lib/numericValidators");

const MAX_SETS_PER_CHANGE = 50;
const DAILY_LIMIT = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
/** A proposal the user never answered goes stale. */
const PROPOSAL_TTL_MS = 60 * 60 * 1000;
const MAX_INT4 = 2147483647;
const FIELDS = ["weight", "reps", "rir", "rpe"];
const LIMITS = { weight: 5000, reps: 1000, rir: 20, rpe: 10 };

const isId = (n) => Number.isInteger(n) && n > 0 && n <= MAX_INT4;
const iso = (d) => (d ? new Date(d).toISOString() : null);
const sideName = { L: "left", R: "right" };

/** Thrown inside a transaction so everything in it rolls back. */
class ChangeConflict extends Error {}

async function accessAllowed(prisma, userId) {
  return setEditsAllowed(await prisma.aiConsent.findUnique({ where: { userId } }));
}

/** "Set 2", or "Set 2 left" for a one-sided lift: counted per side. */
function labelSets(sets) {
  const seen = {};
  const labels = new Map();
  for (const set of sets) {
    const side = sideName[set.side] ?? "";
    seen[side] = (seen[side] ?? 0) + 1;
    labels.set(set.id, `Set ${seen[side]}${side ? ` ${side}` : ""}`);
  }
  return labels;
}

/** One workout with its sets. Notes only when the user shares plans and notes too. */
async function loadWorkout(userId, workoutId, { prisma = prismaDefault } = {}) {
  const consent = await prisma.aiConsent.findUnique({ where: { userId } });
  if (!setEditsAllowed(consent)) return { error: "set_access_off" };
  if (!isId(workoutId)) return { error: "workout_not_found" };
  const notes = plansAllowed(consent);
  const noteOf = (row) => (notes && row.notes ? { notes: row.notes } : {});
  const session = await prisma.workoutSession.findFirst({
    where: { id: workoutId, userId },
    select: {
      id: true,
      name: true,
      performedAt: true,
      completedAt: true,
      notes,
      workoutTemplate: { select: { name: true } },
      sessionExercises: {
        orderBy: { order: "asc" },
        select: {
          exerciseName: true,
          notes,
          sets: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              notes,
              weight: true,
              reps: true,
              rir: true,
              rpe: true,
              side: true,
              durationSec: true,
            },
          },
        },
      },
    },
  });
  if (!session) return { error: "workout_not_found" };
  return {
    workoutId: session.id,
    date: iso(session.performedAt),
    name: session.name ?? session.workoutTemplate?.name ?? null,
    finished: session.completedAt != null,
    ...noteOf(session),
    exercises: session.sessionExercises.map((ex) => {
      const labels = labelSets(ex.sets);
      return {
        name: ex.exerciseName,
        ...noteOf(ex),
        sets: ex.sets.map((s) => ({
          setId: s.id,
          label: labels.get(s.id),
          weight: s.weight,
          reps: s.reps,
          rir: s.rir,
          rpe: s.rpe,
          ...(s.durationSec != null && { durationSec: s.durationSec }),
          ...noteOf(s),
        })),
      };
    }),
  };
}

function parseField(field, raw) {
  if (raw === null) {
    // A set without reps reads as never logged, which would be a delete.
    if (field === "reps") return { error: "reps cannot be cleared" };
    return { value: null };
  }
  if (typeof raw !== "number") return { error: `${field} must be a number` };
  const parsed = validateOptionalNonNegDecimal(raw, {
    maxDecimals: field === "rir" ? 0 : 2,
    fieldName: field,
  });
  if (!parsed.ok) return { error: parsed.error };
  if (field === "reps" && parsed.value === 0) return { error: "reps must be above 0" };
  if (parsed.value > LIMITS[field]) {
    return { error: `${field} cannot be more than ${LIMITS[field]}` };
  }
  return { value: parsed.value };
}

/** @returns {{ wanted: Map<number, object> } | { error, message }} */
function parseChanges(changes) {
  const fail = (message) => ({ error: "invalid_change", message });
  if (!Array.isArray(changes) || changes.length === 0) {
    return fail("changes must list at least one set");
  }
  if (changes.length > MAX_SETS_PER_CHANGE) {
    return fail(`at most ${MAX_SETS_PER_CHANGE} sets per change`);
  }
  const wanted = new Map();
  for (const change of changes) {
    if (!change || !isId(change.setId)) return fail("setId must come from get_workout");
    if (wanted.has(change.setId)) return fail(`set ${change.setId} is listed twice`);
    const values = {};
    for (const field of FIELDS) {
      if (change[field] === undefined) continue;
      const parsed = parseField(field, change[field]);
      if (parsed.error) return fail(`set ${change.setId}: ${parsed.error}`);
      values[field] = parsed.value;
    }
    if (Object.keys(values).length === 0) {
      return fail(`set ${change.setId}: give a new weight, reps, rir or rpe`);
    }
    wanted.set(change.setId, values);
  }
  return { wanted };
}

const describe = (row) => ({
  changeId: row.id,
  status: row.status,
  createdAt: iso(row.createdAt),
  appliedAt: iso(row.appliedAt),
  undoneAt: iso(row.undoneAt),
  sets: row.changes,
});

/**
 * Store a change without making it. The row holds the before values, so apply
 * can tell whether anything moved since the user was asked.
 */
async function proposeSetChange(userId, changes, { prisma = prismaDefault, now = () => new Date() } = {}) {
  if (!(await accessAllowed(prisma, userId))) return { error: "set_access_off" };
  const parsed = parseChanges(changes);
  if (parsed.error) return parsed;
  const { wanted } = parsed;

  const rows = await prisma.workoutSet.findMany({
    where: {
      id: { in: [...wanted.keys()] },
      workoutSession: { userId, completedAt: { not: null } },
    },
    select: {
      id: true,
      weight: true,
      reps: true,
      rir: true,
      rpe: true,
      workoutSession: { select: { id: true, performedAt: true } },
      sessionExercise: {
        select: {
          exerciseName: true,
          sets: { orderBy: { order: "asc" }, select: { id: true, side: true } },
        },
      },
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const missing = [...wanted.keys()].filter((id) => !byId.has(id));
  if (missing.length > 0) {
    return {
      error: "sets_not_found",
      message: `No set in a finished workout with id ${missing.join(", ")}`,
    };
  }

  const stored = [];
  for (const [id, values] of wanted) {
    const row = byId.get(id);
    const changed = Object.keys(values).filter((f) => values[f] !== row[f]);
    if (changed.length === 0) continue;
    const pick = (from) => Object.fromEntries(changed.map((f) => [f, from[f]]));
    stored.push({
      setId: id,
      workoutId: row.workoutSession.id,
      date: iso(row.workoutSession.performedAt),
      exercise: row.sessionExercise?.exerciseName ?? null,
      label: labelSets(row.sessionExercise?.sets ?? []).get(id) ?? "Set",
      // The whole set as it was, so "160 x 66" can be shown, not just "66".
      was: { weight: row.weight, reps: row.reps, rir: row.rir, rpe: row.rpe },
      before: pick(row),
      after: pick(values),
    });
  }
  if (stored.length === 0) {
    return { error: "invalid_change", message: "Those sets already have those numbers" };
  }

  await prisma.aiSetChange.deleteMany({
    where: {
      userId,
      status: "proposed",
      createdAt: { lt: new Date(now().getTime() - PROPOSAL_TTL_MS) },
    },
  });
  const row = await prisma.aiSetChange.create({
    data: { userId, status: "proposed", changes: stored, createdAt: now() },
  });
  return describe(row);
}

/**
 * Write one stored change in one direction, all sets or none. A set only
 * moves if it still holds the numbers we expect, so a newer edit (in the app
 * or by a later change) is never overwritten.
 */
async function writeChange(prisma, { userId, changeId, claim, set, from, to }) {
  try {
    return await prisma.$transaction(async (tx) => {
      // Claiming the row first makes a double call apply once.
      const claimed = await tx.aiSetChange.updateMany({
        where: { id: changeId, userId, ...claim },
        data: set,
      });
      if (claimed.count !== 1) return { error: "change_not_found" };
      const row = await tx.aiSetChange.findFirst({ where: { id: changeId, userId } });
      for (const change of row.changes) {
        const moved = await tx.workoutSet.updateMany({
          where: {
            id: change.setId,
            ...change[from],
            workoutSession: { userId, completedAt: { not: null } },
          },
          data: change[to],
        });
        if (moved.count !== 1) throw new ChangeConflict();
      }
      return describe(row);
    });
  } catch (err) {
    if (err instanceof ChangeConflict) return { error: "sets_changed_since" };
    throw err;
  }
}

async function applySetChange(userId, changeId, { prisma = prismaDefault, now = () => new Date() } = {}) {
  if (!(await accessAllowed(prisma, userId))) return { error: "set_access_off" };
  if (!isId(changeId)) return { error: "change_not_found" };
  const at = now();
  const today = await prisma.aiSetChange.count({
    where: { userId, appliedAt: { gte: new Date(at.getTime() - DAY_MS) } },
  });
  if (today >= DAILY_LIMIT) return { error: "daily_limit" };
  return writeChange(prisma, {
    userId,
    changeId,
    claim: {
      status: "proposed",
      createdAt: { gte: new Date(at.getTime() - PROPOSAL_TTL_MS) },
    },
    set: { status: "applied", appliedAt: at },
    from: "before",
    to: "after",
  });
}

/** Undo from the app: the owner may always take a change back. */
async function undoSetChange(userId, changeId, { prisma = prismaDefault, now = () => new Date() } = {}) {
  if (!isId(changeId)) return { error: "change_not_found" };
  return writeChange(prisma, {
    userId,
    changeId,
    claim: { status: "applied" },
    set: { status: "undone", undoneAt: now() },
    from: "after",
    to: "before",
  });
}

/** Undo from an assistant: only while the user lets assistants fix sets. */
async function undoSetChangeForAssistant(userId, changeId, deps = {}) {
  if (!(await accessAllowed(deps.prisma || prismaDefault, userId))) return { error: "set_access_off" };
  return undoSetChange(userId, changeId, deps);
}

/** Changes that were made, newest first. Proposals nobody accepted are left out. */
async function listSetChanges(userId, { prisma = prismaDefault, limit = 20 } = {}) {
  const rows = await prisma.aiSetChange.findMany({
    where: { userId, status: { in: ["applied", "undone"] } },
    orderBy: { appliedAt: "desc" },
    take: limit,
  });
  return { changes: rows.map(describe) };
}

async function listSetChangesForAssistant(userId, deps = {}) {
  if (!(await accessAllowed(deps.prisma || prismaDefault, userId))) return { error: "set_access_off" };
  return listSetChanges(userId, deps);
}

module.exports = {
  loadWorkout,
  proposeSetChange,
  applySetChange,
  undoSetChange,
  undoSetChangeForAssistant,
  listSetChanges,
  listSetChangesForAssistant,
  MAX_SETS_PER_CHANGE,
  DAILY_LIMIT,
  PROPOSAL_TTL_MS,
};
