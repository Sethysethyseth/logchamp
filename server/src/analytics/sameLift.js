const { docsFor } = require("./searchCatalog");
const { searchWords } = require("./searchWords");

/**
 * Is a new exercise's name a lift the app already has, said another way? The
 * same words in any order, shorthand and plurals read alike, gear named or not:
 * "DB press, incline", "hack squat machine". Every word must match, so a typo or
 * an extra word ("paused hack squat") is a new exercise. Only stops a duplicate
 * from being made: what a logged name counts toward is resolve.js alone.
 */
const inOrder = (words) => words.join(" ");
const anyOrder = (words) => [...new Set(words)].sort().join(" ");

function add(map, key, row) {
  if (!key) return;
  if (!map.has(key)) map.set(key, row);
  // Two lifts with the same words ("low to high", "high to low"): the order decides.
  else if (map.get(key)?.exerciseId !== row.exerciseId) map.set(key, null);
}

const indexes = new WeakMap();
function indexFor(catalog) {
  const known = indexes.get(catalog);
  if (known) return known;
  const index = { ordered: new Map(), any: new Map() };
  for (const doc of docsFor(catalog)) {
    const texts = [doc.name.words, doc.name.core, ...doc.aliases.map((a) => a.words)];
    for (const words of texts) {
      if (!index.ordered.has(inOrder(words))) index.ordered.set(inOrder(words), doc.row);
      add(index.any, anyOrder(words), doc.row);
    }
    add(index.any, anyOrder([...doc.name.words, ...doc.equipment]), doc.row);
  }
  indexes.set(catalog, index);
  return index;
}

const sameWords = (a, b) => anyOrder(searchWords(a)) === anyOrder(searchWords(b));

/**
 * `own` = the user's exercises, `excludeId` = the one being edited: it is never
 * its own duplicate, and respelling it stays allowed.
 * @returns {{ name, exerciseId, userExerciseId } | null}
 */
function sameLift(catalog, own, name, { excludeId = null } = {}) {
  const words = searchWords(name);
  if (!words.length) return null;
  const editing = excludeId == null ? null : own.find((x) => x.id === excludeId);
  if (editing && sameWords(editing.name, name)) return null;

  const mine = own.find((x) => x !== editing && sameWords(x.name, name));
  if (mine) return { name: mine.name, exerciseId: null, userExerciseId: mine.id };

  const { ordered, any } = indexFor(catalog);
  const row = ordered.get(inOrder(words)) ?? any.get(anyOrder(words));
  return row ? { name: row.name, exerciseId: row.exerciseId, userExerciseId: null } : null;
}

module.exports = { sameLift };
