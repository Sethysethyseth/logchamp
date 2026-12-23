const { normalizeExerciseName } = require("./normalize");
const { searchWords, wordParts, splitWord, closestWords, looseness, muscleWords, ALL_MUSCLE_WORDS } = require("./searchWords");

const LIFTING_CATEGORIES = new Set([
  "strength",
  "powerlifting",
  "olympic weightlifting",
  "strongman",
]);

/* The catalog's equipment field, in the words people type. */
const EQUIPMENT_WORDS = {
  "body only": ["bodyweight"],
  "e-z curl bar": ["ez", "bar"],
  "exercise ball": ["ball"],
  other: [],
};

/**
 * Points for one result. Only the gaps matter:
 * - the full name typed out beats everything;
 * - a lift you log often beats what a short name usually means ("curl" is
 *   dumbbell curls if that is what you do), one logged once does not;
 * - with no history, a common lift beats a rare one, whatever the alphabet says.
 */
const POINTS = {
  fullName: 200,
  fullAlias: 50,
  wholeWords: 20,
  wordStarts: 8,
  popularity: { staple: 30, common: 18, known: 8 },
  usageStep: 30, // times log2(1 + uses)
  usageMax: 90,
  custom: 30,
  viaAlias: -4,
  viaEquipment: -4,
  viaMuscle: -8,
  otherMuscle: -20, // "back" is rows and pull-ups before it is the back squat
  dropped: [0, -6, -24], // a word nothing matched, by looseness()
  extraWord: -2,
  extraWordsMax: 6,
  startsWithQuery: 3,
  endsWithQuery: 3,
};

/* Fewer matches than this and the closest lifts are listed under them. */
const FEW = 5;
/* A word this many lifts share is one people type every day. */
const EVERYDAY = 5;

/* How well one typed word matches; the worst word decides for the row. */
const MATCH = { NONE: 0, INSIDE: 1, STARTS: 2, WHOLE: 3 };

/* `typing` = the last word, which may be half typed. Before it, a single letter
   is a word of its own ("t bar"). */
function matchWord(typed, words, parts, typing) {
  if (words.includes(typed)) return MATCH.WHOLE;
  if (typed.length === 1 && !typing) return MATCH.NONE;
  let best = MATCH.NONE;
  for (const w of words) {
    if (w.startsWith(typed)) best = Math.max(best, MATCH.STARTS);
    else if (typed.length >= 3 && w.includes(typed)) best = Math.max(best, MATCH.INSIDE);
  }
  for (const p of parts) if (p.startsWith(typed)) best = Math.max(best, MATCH.STARTS);
  return best;
}

/* "Barbell Bench Press - Medium Grip" is the plain bench press: the grip can be
   searched, but it does not count as an extra word. */
const PLAIN_SUFFIX = /\s+-\s+medium grip$/i;

function makeText(text) {
  const words = searchWords(text);
  const core = searchWords(String(text ?? "").replace(PLAIN_SUFFIX, ""));
  if (!core.length) core.push(...(words.length ? words : [""]));
  return { words, core, parts: wordParts(words), key: core.join(" ") };
}

/** Every catalog lift with its name, aliases and equipment as search words. Built once per catalog. */
const catalogDocs = new WeakMap();
function docsFor(catalog) {
  if (!catalog || !catalog.byNormalizedName) return [];
  const known = catalogDocs.get(catalog);
  if (known) return known;

  const docs = new Map();
  for (const entry of catalog.byNormalizedName.values()) {
    if (!LIFTING_CATEGORIES.has(entry.category)) continue;
    const equipment = EQUIPMENT_WORDS[entry.equipment] || searchWords(entry.equipment);
    docs.set(entry.id, {
      id: `catalog:${entry.id}`,
      name: makeText(entry.name),
      aliases: [],
      equipment,
      muscles: muscleWords(entry.primaryMuscles),
      base: POINTS.popularity[catalog.popularity?.get(entry.id)] || 0,
      row: makeCatalogRow(entry),
    });
  }
  for (const [alias, entry] of (catalog.byAlias || new Map()).entries()) {
    docs.get(entry.id)?.aliases.push({ ...makeText(alias), text: alias });
  }
  for (const [id, terms] of (catalog.searchTerms || new Map()).entries()) {
    for (const term of terms) docs.get(id)?.aliases.push({ ...makeText(term), text: term });
  }
  const list = [...docs.values()];
  catalogDocs.set(catalog, list);
  return list;
}

function musclesFromUserEntry(entry, wanted) {
  return Object.entries(entry.muscles || {})
    .filter(([, designation]) => designation === wanted)
    .map(([muscle]) => muscle)
    .sort();
}

function makeCatalogRow(entry) {
  return {
    source: "catalog",
    exerciseId: entry.id,
    userExerciseId: null,
    name: entry.name,
    matchedAlias: null,
    primaryMuscles: entry.primaryMuscles || [],
    secondaryMuscles: entry.secondaryMuscles || [],
    equipment: entry.equipment ?? null,
  };
}

function makeUserDoc(entry) {
  return {
    id: `user:${entry.id}`,
    name: makeText(entry.name),
    aliases: [],
    equipment: [],
    muscles: muscleWords(musclesFromUserEntry(entry, "primary")),
    base: POINTS.custom,
    row: {
      source: "userExercise",
      exerciseId: null,
      userExerciseId: entry.id,
      name: entry.name,
      matchedAlias: null,
      primaryMuscles: musclesFromUserEntry(entry, "primary"),
      secondaryMuscles: musclesFromUserEntry(entry, "secondary"),
      equipment: null,
    },
  };
}

/* A muscle and nothing else. "Ham" may still be on its way to hammer curls. */
const isMuscle = (typed) => typed.length === 1 && typed[0].length >= 4 && ALL_MUSCLE_WORDS.has(typed[0]);

/**
 * One lift against the typed words, or null when a word is missing from it.
 * `loose` lets it miss the words that only say how the lift is set up.
 */
function scoreText(doc, text, typed, loose) {
  let worst = MATCH.WHOLE;
  let own = 0;
  let borrowed = 0;
  let viaMuscle = 0;
  let dropped = 0;
  let telling = 0;
  for (const [i, word] of typed.entries()) {
    const typing = i === typed.length - 1;
    let m = matchWord(word, text.words, text.parts, typing);
    if (m >= MATCH.STARTS) own += 1;
    else {
      // "barbell rdl", "dumbbell hammer curl": the rest may sit in the name or the equipment.
      const elsewhere = matchWord(word, [...doc.name.words, ...doc.equipment], doc.name.parts, typing);
      if (elsewhere > m) {
        m = elsewhere;
        borrowed += 1;
      } else if (m > MATCH.NONE) own += 1;
      // "Abs", "trap shrug": the muscle it works, when no name says it as well.
      if (m < MATCH.STARTS && (typed.length === 1 ? word.length >= 3 || word === "ab" : true)) {
        const muscle = matchWord(word, doc.muscles, [], typing && word.length >= 3);
        if (muscle >= MATCH.STARTS) {
          if (m === MATCH.INSIDE) own -= 1;
          m = muscle;
          viaMuscle += 1;
        }
      }
    }
    if (m === MATCH.NONE) {
      const give = loose ? looseness(typed, i, typing) : 0;
      if (!give) return null;
      dropped += POINTS.dropped[give];
      continue;
    }
    if (loose && !looseness(typed, i, typing)) telling += 1;
    worst = Math.min(worst, m);
  }
  if (!own && viaMuscle < typed.length) return null;
  if (loose && !telling) return null;

  const { core } = text;
  const last = typed[typed.length - 1];
  const extra = Math.min(POINTS.extraWordsMax, Math.max(0, doc.name.core.length - typed.length));
  const points =
    (worst === MATCH.WHOLE ? POINTS.wholeWords : POINTS.wordStarts) +
    borrowed * POINTS.viaEquipment +
    viaMuscle * POINTS.viaMuscle +
    (isMuscle(typed) && !doc.muscles.includes(typed[0]) ? POINTS.otherMuscle : 0) +
    dropped +
    extra * POINTS.extraWord +
    (core[0].startsWith(typed[0]) ? POINTS.startsWithQuery : 0) +
    (core[core.length - 1] === last ? POINTS.endsWithQuery : 0);
  return { inside: worst === MATCH.INSIDE, points };
}

function usagePoints(uses) {
  const n = Number(uses);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(POINTS.usageMax, POINTS.usageStep * Math.log2(1 + n));
}

function matchDoc(doc, typed, typedKey, usageByKey, loose) {
  let best = scoreText(doc, doc.name, typed, loose);
  if (best && doc.name.key === typedKey) best.points += POINTS.fullName;

  let alias = null;
  for (const text of doc.aliases) {
    const hit = scoreText(doc, text, typed, loose);
    if (!hit) continue;
    hit.points += text.key === typedKey ? POINTS.fullAlias : POINTS.viaAlias;
    if (!alias || hit.points > alias.points) alias = { ...hit, text: text.text };
  }
  if (!best && !alias) return null;
  if (!best || (alias && (best.inside > alias.inside || (best.inside === alias.inside && alias.points > best.points)))) {
    best = alias;
  }
  return {
    inside: best.inside,
    points: best.points + doc.base + usagePoints(usageByKey?.get?.(doc.id)),
    row: alias ? { ...doc.row, matchedAlias: alias.text } : doc.row,
  };
}

function run(docs, typed, usageByKey, loose = false) {
  const key = typed.join(" ");
  const hits = [];
  for (const doc of docs) {
    const hit = matchDoc(doc, typed, key, usageByKey, loose);
    if (hit) hits.push(hit);
  }
  return hits;
}

/**
 * The typed words with run-together ones split ("latpulldown") and, only when
 * `guess` is set, misspelt ones swapped for the nearest known word.
 */
function readings(typed, vocabulary, guess, everyday) {
  let out = [[]];
  for (const word of typed) {
    let options = [[word]];
    let isKnown = false;
    for (const w of vocabulary) {
      if (w.startsWith(word)) {
        isKnown = true;
        break;
      }
    }
    if (!isKnown) {
      const split = splitWord(word, vocabulary);
      if (split) options = [split];
      else if (guess) {
        const close = closestWords(word, vocabulary, everyday).slice(0, 4);
        if (close.length) options = close.map((w) => [w]);
      }
    }
    out = out.flatMap((before) => options.map((o) => [...before, ...o])).slice(0, 16);
  }
  return out;
}

/**
 * Search the catalog and the user's own exercises.
 * `usageByKey` maps "catalog:<id>" / "user:<id>" to how much this user logs it.
 * `fuzzy` is true when nothing matched as typed and the rows are guesses (a
 * spelling, the closest lift, or lifts for a muscle): callers must not pick one without a tap.
 * @returns {{ results: object[], total: number, hasMore: boolean, fuzzy: boolean }}
 */
function searchCatalog(catalog, userIndex, query, { limit = 10, usageByKey } = {}) {
  const typed = normalizeExerciseName(query) ? searchWords(query) : [];
  if (!typed.length) return { results: [], total: 0, hasMore: false, fuzzy: false };

  const clampedLimit = Math.max(1, Math.min(50, Number(limit) || 10));
  const docs = [...docsFor(catalog)];
  if (userIndex && typeof userIndex.values === "function") {
    for (const entry of userIndex.values()) docs.push(makeUserDoc(entry));
  }

  // A muscle is not a lift: "abs" and Enter must not log a plank.
  let fuzzy = typed.length === 1 && ALL_MUSCLE_WORDS.has(typed[0]);
  let hits = run(docs, typed, usageByKey);
  if (!hits.length) fuzzy = false;
  if (hits.length && hits.length < FEW) {
    // "Weighted dips" is one odd lift by name: offer the plain ones under it.
    const near = run(docs, typed, usageByKey, true).filter((hit) => !hit.inside);
    for (const hit of near) hit.near = true;
    hits.push(...near);
  }
  if (!hits.length) {
    const seenIn = new Map();
    for (const doc of docs) {
      const words = new Set([...doc.equipment, ...doc.muscles]);
      for (const text of [doc.name, ...doc.aliases]) for (const w of [...text.words, ...text.parts]) words.add(w);
      for (const w of words) seenIn.set(w, (seenIn.get(w) || 0) + 1);
    }
    const vocabulary = new Set(seenIn.keys());
    const everyday = new Set([...vocabulary].filter((w) => seenIn.get(w) >= EVERYDAY));
    hits = readings(typed, vocabulary, false).flatMap((words) => run(docs, words, usageByKey));
    if (!hits.length) {
      const guesses = readings(typed, vocabulary, true, everyday);
      for (const loose of [false, true]) {
        if (hits.length) break;
        hits = guesses.flatMap((words) => run(docs, words, usageByKey, loose)).filter((hit) => !hit.inside);
      }
      fuzzy = hits.length > 0;
    }
  }

  const seen = new Set();
  const rows = hits
    .sort(
      (a, b) =>
        a.inside - b.inside ||
        Boolean(a.near) - Boolean(b.near) ||
        b.points - a.points ||
        a.row.name.localeCompare(b.row.name, undefined, { sensitivity: "base" })
    )
    .map((hit) => hit.row)
    .filter((row) => {
      const id = `${row.source}:${row.exerciseId ?? row.userExerciseId}`;
      return !seen.has(id) && seen.add(id);
    });

  return {
    results: rows.slice(0, clampedLimit),
    total: rows.length,
    hasMore: rows.length > clampedLimit,
    fuzzy,
  };
}

module.exports = { searchCatalog, docsFor };
