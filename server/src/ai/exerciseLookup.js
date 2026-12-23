/**
 * Exercise search for assistants: the app's own search, over the catalog and
 * the user's custom exercises, several names at a time.
 */

const prismaDefault = require("../lib/prisma");
const { loadCatalog, resolveExercise, searchCatalog } = require("../analytics");
const { buildUserExerciseIndex } = require("../analytics/userExercises");
const { loadExerciseUsage: loadUsageDefault } = require("../lib/exerciseUsage");

const DEFAULT_MATCHES = 5;

async function lookupExercises(userId, { names, limit = DEFAULT_MATCHES }, deps = {}) {
  const prisma = deps.prisma || prismaDefault;
  const [customRows, usageByKey] = await Promise.all([
    prisma.userExercise.findMany({ where: { userId } }),
    (deps.loadExerciseUsage || loadUsageDefault)(userId),
  ]);
  const catalog = loadCatalog();
  const userIndex = buildUserExerciseIndex(customRows);
  return {
    results: names.map((name) => {
      const known = resolveExercise({ exerciseName: name }, catalog, userIndex);
      return {
        searched: name,
        // What a draft using this exact name would be tracked as.
        trackedAs: known.resolved ? (known.userExercise ?? known.catalogEntry).name : null,
        matches: searchCatalog(catalog, userIndex, name, { limit, usageByKey }).results.map((r) => ({
          name: r.name,
          ...(r.exerciseId != null ? { exerciseId: r.exerciseId } : { userExerciseId: r.userExerciseId }),
          custom: r.source === "userExercise",
          primaryMuscles: r.primaryMuscles,
          secondaryMuscles: r.secondaryMuscles,
          equipment: r.equipment,
        })),
      };
    }),
  };
}

module.exports = { lookupExercises };
