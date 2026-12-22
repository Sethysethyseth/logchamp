/**
 * How exercise SEARCH reads words. Search only: the resolver, which decides
 * what a logged name counts toward, keeps its own exact rules
 * (exercise-aliases-rationale.md: never fuzzy) and must not use this file.
 */

const SHORTHAND = {
  bb: "barbell",
  db: "dumbbell",
  dbs: "dumbbell",
  kb: "kettlebell",
  kbs: "kettlebell",
  bw: "bodyweight",
  flye: "fly",
  flies: "fly",
  ups: "up",
};

/* Two words for the same thing. The first is what people type, the second is
   the one both sides are read as. */
const SAME_WORD = {
  single: "one",
  1: "one",
  legged: "leg",
  armed: "arm",
  laying: "lying",
  sitting: "seated",
  peck: "pec",
  calve: "calf",
  quadricep: "quad",
};

/* Written as one word, two words or with a hyphen: all three are the same lift. */
const COMPOUNDS = new Map(
  [
    ["pull", "up"], ["push", "up"], ["chin", "up"], ["sit", "up"], ["step", "up"], ["get", "up"],
    ["pull", "down"], ["push", "down"], ["pull", "over"], ["cross", "over"], ["kick", "back"],
    ["dead", "lift"], ["skull", "crusher"], ["body", "weight"], ["roll", "out"],
  ].map((parts) => [parts.join(""), parts])
);

/* Opposite movements one letter apart: never offered as a typo of each other. */
const OPPOSITES = [/^abduct/, /^adduct/];

function foldWord(word) {
  if (SHORTHAND[word]) return SHORTHAND[word];
  let w = word;
  if (w.length > 4 && /(ss|ch|sh|x)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  w = SHORTHAND[w] || w;
  return SAME_WORD[w] || w;
}

/** "Pull-Ups (wide)" -> ["pullup", "wide"]. */
function searchWords(text) {
  const raw = String(text ?? "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(foldWord);
  const out = [];
  for (let i = 0; i < raw.length; i += 1) {
    const joined = i + 1 < raw.length ? raw[i] + raw[i + 1] : "";
    if (COMPOUNDS.has(joined)) {
      out.push(joined);
      i += 1;
    } else {
      out.push(raw[i]);
    }
  }
  return out;
}

const OTHER_WORDS = new Map();
for (const [typed, word] of Object.entries(SAME_WORD)) {
  OTHER_WORDS.set(word, [...(OTHER_WORDS.get(word) || []), typed]);
}

/** What else half-typed words may be on the way to: "pull u" is pull-ups, "singl" is one-arm. */
function wordParts(words) {
  return words.flatMap((w) => [...(COMPOUNDS.get(w) || []), ...(OTHER_WORDS.get(w) || [])]);
}

/** Edits between two words (a swap of neighbours is one edit), or limit + 1 once past the limit. */
function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    before = prev;
    prev = row;
  }
  return Math.min(prev[b.length], limit + 1);
}

/** "latpulldown" -> ["lat", "pulldown"]. The last piece may still be half typed. Null when it does not split. */
function splitWord(word, vocabulary) {
  for (let cut = word.length - 3; cut >= 3; cut -= 1) {
    const head = word.slice(0, cut);
    if (!vocabulary.has(head)) continue;
    const tail = word.slice(cut);
    if (vocabulary.has(foldWord(tail))) return [head, foldWord(tail)];
    for (const known of vocabulary) if (known.startsWith(tail)) return [head, tail];
    const rest = splitWord(tail, vocabulary);
    if (rest) return [head, ...rest];
  }
  return null;
}

/**
 * Known words closest to a misspelt one. Same first letter, one edit (two from
 * six letters up). Short words are left alone: "belt" is not a typo of "bent".
 */
function closestWords(word, vocabulary) {
  if (word.length < 5) return [];
  let limit = word.length >= 6 ? 2 : 1;
  let best = [];
  for (const known of vocabulary) {
    if (known[0] !== word[0] || known.length < 4) continue;
    if (OPPOSITES.some((re) => re.test(word)) && OPPOSITES.some((re) => re.test(known))) continue;
    const d = editDistance(word, known, limit);
    if (d > limit) continue;
    if (d < limit) best = [];
    limit = d;
    best.push(known);
  }
  return best;
}

module.exports = { searchWords, wordParts, splitWord, closestWords, editDistance };
