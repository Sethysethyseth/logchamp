/**
 * How exercise SEARCH reads words. Search only: the resolver, which decides
 * what a logged name counts toward, keeps its own exact rules
 * (exercise-aliases-rationale.md: never fuzzy) and must not use this file.
 * sameLift.js uses it too, to stop a duplicate custom exercise.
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
  alternating: "alternate",
  alternative: "alternate",
  revers: "reverse",
  banded: "band",
};

/* Glue between the words that count. "Curls with dumbbells" is dumbbell curls. */
const FILLER = new Set("a an the and or of on in to with using for from by at".split(" "));

/* One word that is really two, too short for splitWord to dare, or another lift's name. */
const JOINED = { ezbar: ["ez", "bar"], tbar: ["t", "bar"], vbar: ["v", "bar"], pressup: ["pushup"], pressdown: ["pushdown"] };

/**
 * How a lift is set up, not which lift it is: the first words to give up when
 * nothing has them all. What it is loaded with matters more than the rest, since
 * dropping it can change the lift.
 */
const LOADS = new Set(
  "barbell dumbbell kettlebell cable machine smith band ez rope bodyweight weighted assisted".split(" ")
);
const SETUPS = new Set(
  ("flat seated standing lying kneeling wide close narrow medium neutral grip overhand underhand one two arm hand handed " +
    "alternate bar plate loaded strength lever leverage 45 degree angled exercise isometric paused pause tempo slow custom left right both").split(" ")
);

/** 0 = the word is the lift, 1 = how it is set up, 2 = what it is loaded with. */
function looseness(words, i, isLast) {
  const w = words[i];
  if (LOADS.has(w)) return 2;
  // "Leg" is setup in "one leg", the lift itself in "leg press"; "arm" is not in "straight arm".
  if (w === "leg") return words[i - 1] === "one" ? 1 : 0;
  if (w === "arm") return ["one", "two"].includes(words[i - 1]) ? 1 : 0;
  if (SETUPS.has(w) || (w === "hammer" && words[i + 1] === "strength")) return 1;
  if (w === "straight" && words[i + 1] === "bar") return 1;
  if (w === "low" && words[i + 1] === "incline") return 1;
  // Still being typed: "bench press wit".
  return isLast && [...FILLER, ...SETUPS].some((s) => s.startsWith(w)) ? 1 : 0;
}

/* What people call a muscle. The first name is the one a half-typed word may lead to. */
const MUSCLE_WORDS = {
  abdominals: ["abs", "ab", "abdominal", "core"],
  hamstrings: ["hamstring", "ham", "hammie"],
  quadriceps: ["quad", "thigh"],
  biceps: ["bicep", "bi"],
  triceps: ["tricep", "tri"],
  shoulders: ["shoulder", "delt", "deltoid"],
  chest: ["chest", "pec", "pectoral"],
  "middle back": ["back", "rhomboid"],
  lats: ["lat", "back"],
  "lower back": ["back", "erector"],
  traps: ["trap", "trapeziu"],
  calves: ["calf"],
  glutes: ["glute", "butt", "booty"],
  forearms: ["forearm", "wrist"],
  adductors: ["adductor"],
  abductors: ["abductor"],
  neck: ["neck"],
};
const ALL_MUSCLE_WORDS = new Set(Object.values(MUSCLE_WORDS).flat());
const muscleWords = (muscles) => (muscles || []).flatMap((m) => MUSCLE_WORDS[m] || []);

/* Written as one word, two words or with a hyphen: all three are the same lift. */
const COMPOUNDS = new Map(
  [
    ["pull", "up"], ["push", "up"], ["chin", "up"], ["sit", "up"], ["step", "up"], ["get", "up"],
    ["pull", "down"], ["push", "down"], ["pull", "over"], ["cross", "over"], ["kick", "back"],
    ["dead", "lift"], ["skull", "crusher"], ["body", "weight"], ["roll", "out"],
  ].map((parts) => [parts.join(""), parts])
);

/* Two words for one: press-ups are push-ups. */
const SAME_PAIR = { pressup: "pushup", pressdown: "pushdown", resistanceband: "band" };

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
    .filter((w) => w && !FILLER.has(w))
    .flatMap((w) => JOINED[w] || [foldWord(w)]);
  const out = [];
  for (let i = 0; i < raw.length; i += 1) {
    const joined = i + 1 < raw.length ? raw[i] + raw[i + 1] : "";
    if (COMPOUNDS.has(joined) || SAME_PAIR[joined]) {
      out.push(SAME_PAIR[joined] || joined);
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
 * six letters up). A four-letter word is only read as an everyday one ("bech"
 * is bench), and anything shorter is left alone.
 */
function closestWords(word, vocabulary, everyday = new Set()) {
  if (word.length < 4) return [];
  let limit = word.length >= 6 ? 2 : 1;
  let best = [];
  for (const known of vocabulary) {
    if (known[0] !== word[0] || known.length < 4) continue;
    if (word.length === 4 && !everyday.has(known)) continue;
    // Typos drop letters, they rarely add two: "dragon" is not "drag".
    if (known.length < word.length - 1) continue;
    const side = OPPOSITES.findIndex((re) => re.test(word));
    if (side >= 0 && OPPOSITES[1 - side].test(known)) continue;
    const d = editDistance(word, known, limit);
    if (d > limit) continue;
    if (d < limit) best = [];
    limit = d;
    best.push(known);
  }
  return best;
}

module.exports = { searchWords, wordParts, splitWord, closestWords, editDistance, looseness, muscleWords, ALL_MUSCLE_WORDS };
