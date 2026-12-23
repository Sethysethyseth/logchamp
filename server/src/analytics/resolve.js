const { loadCatalog } = require("./catalog");
const {
  normalizeExerciseName,
  foldExerciseNamePlural,
} = require("./normalize");

/** Exact name, then alias, then plural fold. */
function findByName(normalized, catalog) {
  // catalog.byAlias is optional so hand-built catalogs in tests still work.
  const { byNormalizedName, byAlias = new Map() } = catalog;
  if (byNormalizedName.has(normalized)) {
    return { source: "exerciseName", catalogEntry: byNormalizedName.get(normalized) };
  }

  // Curated colloquial names + plural folds, both directions (folded catalog
  // names live in byAlias; the query is folded here).
  const folded = foldExerciseNamePlural(normalized);
  const entry = byAlias.get(normalized) || byNormalizedName.get(folded) || byAlias.get(folded);
  return entry ? { source: "alias", catalogEntry: entry } : null;
}

function resolveExercise(input, catalog = loadCatalog(), userIndex = new Map()) {
  const { exerciseName, exerciseId, userExerciseId } = input || {};
  const byId = userIndex.byId || new Map();

  if (exerciseId && catalog.byId.has(exerciseId)) {
    return {
      resolved: true,
      source: "exerciseId",
      catalogEntry: catalog.byId.get(exerciseId),
    };
  }

  if (userExerciseId != null && byId.has(userExerciseId)) {
    return {
      resolved: true,
      source: "userExerciseId",
      catalogEntry: null,
      userExercise: byId.get(userExerciseId),
    };
  }

  const normalized = normalizeExerciseName(exerciseName);
  if (normalized) {
    const found = findByName(normalized, catalog);
    const own = userIndex.get(normalized);

    // A catalog lift wins over a custom exercise of the same name, except one
    // added after people could have made their own: theirs keeps its history.
    if (found && !(found.catalogEntry.added && own)) {
      return { resolved: true, ...found };
    }
    if (own) {
      return {
        resolved: true,
        source: "userExercise",
        catalogEntry: null,
        userExercise: own,
      };
    }
  }

  return { resolved: false, source: null, catalogEntry: null };
}

module.exports = { resolveExercise };
