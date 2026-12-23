const { docsFor, searchCatalog } = require("./searchCatalog");
const { searchWords, wordParts } = require("./searchWords");

/**
 * A starting point for a custom exercise: the catalog lift its name is most
 * like, whose muscles can be copied. A suggestion the lifter sees and can
 * change, never used to attribute anything by itself.
 *
 * Lifts sharing words with the name vote on the main muscle, rarer shared words
 * and commoner lifts counting more. When the vote is split ("... press" is
 * chest, shoulders or legs) there is no answer: an empty form beats a wrong one.
 */
const WEIGHT = { staple: 4, common: 3, known: 2 };
const AGREE = 0.7; // share of the vote the winning muscle needs
const NEAR = 0.75; // how close to the best match a lift must be to vote

/* How a lift is loaded or set up says little about what it works. */
const SETUP = new Set(
  "barbell dumbbell kettlebell cable machine smith band ez bar rope chain with plate loaded hammer strength iso one two arm leg seated standing lying kneeling bodyweight weighted wide close narrow grip medium the a on to of from in and".split(" ")
);
/* What kind of lift it is. A name that says one is only like lifts that say it too. */
const MOVES = new Set(
  "curl row press raise fly flye pulldown pullup chinup pullover pushdown pushup extension squat lunge deadlift dip shrug crunch situp plank thrust kickback abductor adductor abduction adduction snatch clean carry walk swing skullcrusher rdl hyperextension".split(" ")
);
/* "Leg" and "arm" are setup in "one leg", the lift itself in "leg press". */
function tellingWords(words) {
  return words.filter((w, i) => !SETUP.has(w) || (w === "leg" && words[i - 1] !== "one"));
}

/* Is it named for something the typed name does not say? "Copenhagen Plank" for "front plank". */
function isOther(doc, typed) {
  const words = [...typed, ...wordParts(typed)];
  return [doc.name, ...doc.aliases].every((text) =>
    tellingWords(text.core).some((w) => !MOVES.has(w) && !words.includes(w))
  );
}

function rarity(docs) {
  const seen = new Map();
  for (const doc of docs) for (const w of new Set(doc.allWords)) seen.set(w, (seen.get(w) || 0) + 1);
  return (w) => Math.log(1 + docs.length / (seen.get(w) || docs.length));
}

function similarLift(catalog, name, { skipId = null } = {}) {
  let typed = [...new Set(searchWords(name))];
  const telling = new Set(tellingWords(typed));
  if (!telling.size) return null;
  if (!skipId) {
    const found = searchCatalog(catalog, new Map(), name, { limit: 1 });
    const [first] = found.results;
    // "Iso press" is a kind of machine, for any muscle: let the lifts vote.
    const vague = typed.length === 2 && typed.includes("iso");
    if (first && !found.fuzzy && !vague) return first;
  }
  typed = typed.filter((w) => w !== "iso");
  const moves = typed.filter((w) => MOVES.has(w));
  const docs = docsFor(catalog)
    .filter((doc) => doc.row.exerciseId !== skipId)
    .map((doc) => {
      const texts = [doc.name, ...doc.aliases];
      return { doc, allWords: texts.flatMap((t) => [...t.words, ...wordParts(t.words)]).concat(doc.equipment) };
    });
  const worth = rarity(docs);
  const scored = [];
  for (const { doc, allWords } of docs) {
    const shared = typed.filter((w) => allWords.includes(w));
    const own = shared.filter((w) => telling.has(w));
    if (!own.length || !moves.every((w) => allWords.includes(w))) continue;
    const score =
      own.reduce((sum, w) => sum + worth(w), 0) +
      shared.filter((w) => !telling.has(w)).reduce((sum, w) => sum + 0.35 * worth(w), 0) -
      0.1 * Math.max(0, doc.name.core.length - shared.length);
    const say = WEIGHT[catalog.popularity?.get(doc.row.exerciseId)] || 1;
    scored.push({ row: doc.row, score, say, other: isOther(doc, typed) });
  }
  // A split vote is asked again of the plain lifts only.
  return elect(scored) || elect(scored.filter((s) => !s.other));
}

/** The lift that speaks for the muscle most of the votes agree on, or null. */
function elect(scored) {
  if (!scored.length) return null;
  const best = Math.max(...scored.map((s) => s.score));
  const near = scored.filter((s) => s.score >= best * NEAR);
  const votes = new Map();
  let total = 0;
  for (const s of near) {
    const say = s.say * s.score * s.score;
    total += say;
    const main = s.row.primaryMuscles[0];
    votes.set(main, (votes.get(main) || 0) + say);
  }
  const [muscle, share] = [...votes].sort((a, b) => b[1] - a[1])[0];
  if (share / total < AGREE) return null;
  const [pick] = near
    .filter((s) => s.row.primaryMuscles[0] === muscle)
    .sort((a, b) => b.score + b.say * 0.3 - (a.score + a.say * 0.3) || a.row.name.localeCompare(b.row.name));
  return pick.row;
}

/* Names repeat on every load and the catalog never changes while running. */
const MAX_KEPT = 2000;
const kept = new Map();

/** Just the name of the similar lift, or null. */
function similarName(catalog, name) {
  if (!kept.has(name)) {
    if (kept.size >= MAX_KEPT) kept.clear();
    kept.set(name, similarLift(catalog, name)?.name ?? null);
  }
  return kept.get(name);
}

module.exports = { similarLift, similarName };
