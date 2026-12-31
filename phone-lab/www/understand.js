/* The second pass for voice logging: from what the phone heard to the set that was most likely said.
 *
 * It does not trust the words. It lists every set that makes sense right now (today's lifts, real
 * weights, reps, RPE), and asks which one SOUNDS most like what was heard, leaning a little towards
 * last time's weight and reps. "Re-E1528" on a day you last did 315 is "three fifteen, two, eight".
 * Pure: no network, no DOM. Scores and how it was tuned: docs/specs/voice-logging.md. */

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const below100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : ""));

/** How people say a number in a gym: 315 is "three fifteen". */
export function sayings(n) {
  const whole = Math.floor(n);
  const tail = n === whole ? "" : ` point ${[...String(n).split(".")[1]].map((d) => ONES[d]).join(" ")}`;
  if (whole < 100) return [below100(whole) + tail];
  const h = ONES[Math.floor(whole / 100)] ?? String(Math.floor(whole / 100));
  const rest = whole % 100;
  if (rest === 0) return [`${h} hundred${tail}`];
  const short = rest < 10 ? `${h} oh ${ONES[rest]}` : `${h} ${below100(rest)}`;
  return [short + tail, `${h} hundred ${below100(rest)}${tail}`, `${h} hundred and ${below100(rest)}${tail}`];
}

/* ------------------------------------------------------------- sounds */

const kept = new Map();
function cached(key, make) {
  if (!kept.has(key)) {
    if (kept.size > 4000) kept.clear();
    kept.set(key, make());
  }
  return kept.get(key);
}

/* One letter per sound. Vowels: a(cat) A(father) e(bed) E(see) i(sit) I(my) o(go) u(but) U(too) Y(say) W(cow) R(her).
   T = th, S = sh, C = ch, J = j, N = ng. */
const SOUND = {
  zero: "zEro", oh: "o", one: "wun", two: "tU", three: "TrE", four: "for", five: "fIv", six: "siks", seven: "sevun", eight: "Yt", nine: "nIn", ten: "ten",
  eleven: "ilevun", twelve: "twelv", thirteen: "TRtEn", fourteen: "fortEn", fifteen: "fiftEn", sixteen: "sikstEn", seventeen: "sevuntEn", eighteen: "YtEn", nineteen: "nIntEn",
  twenty: "twentE", thirty: "TRtE", forty: "fortE", fifty: "fiftE", sixty: "sikstE", seventy: "sevuntE", eighty: "YtE", ninety: "nIntE", hundred: "hundrud",
  point: "pOnt", and: "and", for: "for", times: "tImz", by: "bI", at: "at", reps: "reps", rep: "rep", pounds: "pWndz", pound: "pWnd", kilos: "kElOz", rpe: "ArpEE", rp: "ArpE", rir: "ArIAr",
  to: "tU", too: "tU", free: "frE", ate: "Yt", won: "wun", the: "Tu", a: "u", i: "I", e: "E", r: "Ar", p: "pE", or: "or", are: "Ar", our: "Ar", b: "bE", c: "sE", d: "dE", v: "vE", t: "tE", g: "jE",
  press: "pres", bench: "benC", squat: "skwAt", curl: "kRl", curls: "kRlz", row: "ro", raise: "rYz", fly: "flI", leg: "leg", calf: "kaf", pull: "pul", push: "puS", up: "up", down: "dWn", lat: "lat",
  dumbbell: "dumbel", barbell: "bArbel", cable: "kYbul", machine: "muSEn", incline: "inklIn", overhead: "ovRhed", romanian: "romYnEun", extension: "ikstenSun", deadlift: "dedlift",
  hammer: "hamR", face: "fYs", triceps: "trIseps", biceps: "bIseps", bicep: "bIsep", lateral: "latRul", pulldown: "puldWn", lunge: "lunj", shoulder: "SoldR", chest: "Cest", hip: "hip", thrust: "Trust", dip: "dip", dips: "dips",
};

/** Any other word, by English spelling rules. Rough on purpose: it is only compared, never shown. */
function spell(word) {
  let w = word.replace(/(.)\1/g, "$1");
  const rules = [
    [/^kn/, "n"], [/^wr/, "r"], [/^wh/, "w"], [/tion/g, "Sun"], [/sion/g, "Sun"], [/igh/g, "I"], [/eigh/g, "Y"], [/ough/g, "o"], [/tch/g, "C"], [/ch/g, "C"], [/sh/g, "S"], [/th/g, "T"], [/ph/g, "f"], [/ck/g, "k"],
    [/qu/g, "kw"], [/x/g, "ks"], [/ng$/g, "N"], [/([a-z])a([bcdfgklmnprstvz])e(?=$|[sd]$)/g, "$1Y$2"], [/i([bcdfgklmnprstvz])e(?=$|[sd]$)/g, "I$1"], [/o([bcdfgklmnprstvz])e(?=$|[sd]$)/g, "o$1"], [/u([bcdfgklmnprstvz])e(?=$|[sd]$)/g, "U$1"],
    [/ee|ea|ie/g, "E"], [/oo|ew|ue/g, "U"], [/ou|ow/g, "W"], [/ai|ay|ey/g, "Y"], [/oa/g, "o"], [/er|ir|ur/g, "R"], [/ar/g, "Ar"], [/y$/g, "E"], [/e$/g, ""], [/c(?=[eiy])/g, "s"], [/c/g, "k"], [/q/g, "k"], [/y/g, "i"],
  ];
  for (const [from, to] of rules) w = w.replace(from, to);
  return w || word;
}
const soundOf = (text) => text.split(" ").filter(Boolean).map((w) => SOUND[w] ?? spell(w)).join("");

const VOWELS = new Set("aAeEiIoOuUYWR");
const KIN = ["pb", "td", "kg", "fv", "sz", "Tf", "Td", "Tt", "Ts", "mn", "nN", "rw", "rl", "CS", "CJ", "Jj", "Cj", "Ss", "bv", "Rr", "wl"];
const kin = new Set(KIN.flatMap((k) => [k, k[1] + k[0]]));
const NEAR = new Set(["Ei", "ie", "eY", "YE", "Yi", "ae", "Au", "oO", "oU", "oA", "uo", "IA", "Wo", "WA", "Ru", "Ro", "OI", "ui", "ua", "uA"].flatMap((k) => [k, k[1] + k[0]]));
export const COST = { kin: 0.35, near: 0.3, vowel: 0.6, other: 1, mixed: 1.2, dropVowel: 0.5, drop: 0.85 };
function swap(a, b) {
  if (a === b) return 0;
  const va = VOWELS.has(a);
  const vb = VOWELS.has(b);
  if (kin.has(a + b)) return COST.kin;
  if (va && vb) return NEAR.has(a + b) ? COST.near : COST.vowel;
  return va !== vb ? COST.mixed : COST.other;
}
const drop = (a) => (VOWELS.has(a) ? COST.dropVowel : COST.drop);
/* The same two, looked up by letter: this runs a few hundred thousand times. */
const SWAPS = Array.from({ length: 128 }, (_, a) => Float64Array.from({ length: 128 }, (_, b) => swap(String.fromCharCode(a), String.fromCharCode(b))));
const DROPS = Float64Array.from({ length: 128 }, (_, a) => drop(String.fromCharCode(a)));
const codes = (text) => cached(text, () => [...text].map((c) => c.charCodeAt(0) & 127));

/** From every place in `heard` (what it cost to get there: `from`), the cheapest way through `said`: what it cost to end at each place. */
function walk(from, said, heard) {
  const size = from.length;
  let row = Float64Array.from(from);
  for (let j = 1; j < size; j += 1) row[j] = Math.min(row[j], row[j - 1] + DROPS[heard[j - 1]]);
  for (const s of said) {
    const next = new Float64Array(size);
    const swaps = SWAPS[s];
    const gone = DROPS[s];
    next[0] = row[0] + gone;
    for (let j = 1; j < size; j += 1) {
      const h = heard[j - 1];
      next[j] = Math.min(row[j] + gone, row[j - 1] + swaps[h], next[j - 1] + DROPS[h]);
    }
    row = next;
  }
  return row;
}
function least(rows) {
  const out = Float64Array.from(rows[0]);
  for (let k = 1; k < rows.length; k += 1) for (let i = 0; i < out.length; i += 1) if (rows[k][i] < out[i]) out[i] = rows[k][i];
  return out;
}

/* -------------------------------------------------- what was written down */

/* "1528" may have been "fifteen two eight", and "14.7.5" was "fourteen, seven point five":
   every way to cut the digits, as it would be said. A dot is either "point" or a pause. */
function cuts(token) {
  const parts = token.split(".").filter(Boolean);
  const out = [];
  const go = (part, at, said, cost) => {
    if (part === parts.length) return void out.push({ said, cost });
    const digits = parts[part];
    if (at === digits.length) return go(part + 1, 0, said, cost);
    if (part > 0 && at === 0 && digits[0] === "5") {
      // "8.59": eight point five, nine
      const point = [...said.slice(0, -1), `${said[said.length - 1]} point five`];
      if (digits.length === 1) go(part + 1, 0, point, cost);
      else go(part, 1, point, cost);
    }
    if (part > 0 && digits === "5") cost += LEAN.pause; // ".5" on its own is hardly ever a pause
    for (let n = 1; n <= 3 && at + n <= digits.length; n += 1) {
      const chunk = digits.slice(at, at + n);
      if (n > 1 && chunk[0] === "0") continue;
      go(part, at + n, [...said, sayings(Number(chunk))[0]], cost);
    }
  };
  go(0, 0, [], 0);
  return out.sort((x, y) => x.said.length - y.said.length).slice(0, 16).map((p) => ({ text: p.said.join(" "), cost: p.cost }));
}

/** Every way to say out loud what the phone wrote. */
export function readings(written) {
  const words = ` ${written.toLowerCase()} `
    .replace(/(\d),(\d{3})\b/g, "$1$2")
    .replace(/\br\.?\s*p\.?\s*e\b\.?/g, " rpe ")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/\blbs?\b/g, "pounds")
    .replace(/\bkgs?\b/g, "kilos")
    .replace(/(\d)\s*[x×*]\s*(?=\d)/g, "$1 times ")
    .replace(/@/g, " at ")
    .replace(/[^a-z0-9.\s]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
  let all = [{ text: "", cost: 0 }];
  for (const w of words) {
    let ways;
    if (/^[\d.]+$/.test(w)) ways = cuts(w.slice(0, 9));
    else ways = [{ text: w, cost: 0 }];
    all = all.flatMap((sofar) => ways.map((x) => ({ text: `${sofar.text} ${x.text}`, cost: sofar.cost + x.cost })));
    if (all.length > 24) all = all.sort((a, b) => a.text.length - b.text.length).slice(0, 24);
  }
  const once = new Map();
  for (const x of all.sort((a, b) => a.cost - b.cost)) if (!once.has(soundOf(x.text))) once.set(soundOf(x.text), x.cost);
  return [...once].map(([sound, cost]) => ({ sound, cost }));
}

/* ------------------------------------------------------------- the sets */

export const LEAN = { weight: 2.2, weightFar: 1.2, odd: 0.7, half: 1, pause: 0.8, reps: 0.09, rpe: 0.25, rpeHalf: 0.35, rpeLow: 0.4, unnamed: 0, bare: 0.25 };

const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step + 1e-9) + 1 }, (_, i) => from + i * step);
const WEIGHTS = [...range(2.5, 100, 2.5), ...range(102.5, 400, 2.5), ...range(405, 1000, 5)];
const REPS = range(1, 30, 1);
const EFFORTS = [null, ...range(5, 10, 0.5)];

const weightSounds = (w) => cached(w, () => sayings(w).map((s) => codes(soundOf(s))));
const backwards = (s) => [...s].reverse();

/* How surprising a weight is, next to last time's. */
function weightLean(w, last) {
  let lean = w % 5 === 0 ? 0 : w % 5 === 2.5 ? LEAN.half : LEAN.odd;
  if (last > 0) {
    const off = Math.abs(Math.log(w / last));
    lean += off < 0.35 ? LEAN.weight * off : LEAN.weight * 0.35 + LEAN.weightFar * (off - 0.35);
    if (w === last) lean -= 0.15;
  }
  return lean;
}

/**
 * @param {string | string[]} written what the phone heard; several guesses are fine, best first
 * @param {{ on?: string, lifts: { name: string, last?: number, lastReps?: number }[] }} today
 *   `on`: the lift you are on, used when none is said
 * @returns {{ lift: string, named: boolean, weight: number, reps: number, rpe: number | null, sure: number, cost: number } | null}
 *   `sure`: how far ahead of the next best set it is. Under SURE, show it and ask.
 */
export function understand(written, today) {
  const guesses = (Array.isArray(written) ? written : [written]).filter((t) => /[a-z0-9]/i.test(t ?? ""));
  if (!guesses.length || !today.lifts.length) return null;
  const best = new Map(); // one entry per set
  let bar = Infinity; // the best so far: anything far behind it is not worth finishing
  guesses.forEach((text, nth) => {
    for (const heard of readings(text)) {
      const extra = heard.cost + nth * 0.3;
      if (extra > bar + BEHIND) continue;
      bar = Math.min(bar, ranked(heard.sound, today, extra, bar, best));
    }
  });
  const [first, second] = [...best.values()].sort((a, b) => a.cost - b.cost);
  if (!first) return null;
  return { ...first, sure: Math.min(BEHIND, (second?.cost ?? 99) - first.cost) };
}

const BEHIND = 1.5;

/* Puts every set within BEHIND of the best into `best`; returns the best cost. */
function ranked(sound, today, extra, bar, best) {
  const heard = [...sound].map((c) => c.charCodeAt(0) & 127);
  const n = heard.length;
  const start = new Float64Array(n + 1).fill(1e6);
  start[0] = 0;
  /* From the end back: reps and effort. A tail's row[p] = the cost of saying them over heard[p..]. */
  const flipped = backwards(heard);
  const back = (from, text) => walk(from, backwards(codes(text)), flipped);
  const tails = [];
  const easiest = new Float64Array(n + 1).fill(Infinity);
  const rpeWays = (e) => (e == null ? [""] : sayings(e).flatMap((s) => [soundOf(`rpe ${s}`), soundOf(`at ${s}`), soundOf(s)]));
  for (const e of EFFORTS) {
    const afterRpe = least(rpeWays(e).map((s, i) => back(start, s).map((v) => v + (i === 2 ? LEAN.bare : 0))));
    const afterWord = least([afterRpe, back(afterRpe, SOUND.reps)]);
    for (const r of REPS) {
      const number = back(afterWord, soundOf(sayings(r)[0]));
      const lean = e == null ? 0 : LEAN.rpe + (e % 1 ? LEAN.rpeHalf : 0) + (e < 6 ? LEAN.rpeLow : 0);
      const row = number.reverse();
      for (let p = 0; p <= n; p += 1) {
        row[p] += lean;
        if (row[p] < easiest[p]) easiest[p] = row[p];
      }
      tails.push({ reps: r, rpe: e, row });
    }
  }
  /* From the front: the lift, then the weight. */
  const fronts = today.lifts.map((l) => ({ lift: l, named: true, row: walk(start, codes(soundOf(l.name.toLowerCase())), heard) }));
  const on = today.lifts.find((l) => l.name === today.on);
  if (on) fronts.unshift({ lift: on, named: false, row: start });
  /* "for", "times" or "by" goes between the two halves. Looking for the cheapest, it is said once on the end half;
     a weight that is still in the running gets it on its own half. */
  const joins = ["for", "times", "by"].map((s) => codes(SOUND[s]));
  const easyEnd = Float64Array.from(easiest).reverse();
  const easy = least([easyEnd, ...joins.map((j) => walk(easyEnd, backwards(j), flipped))]).reverse();
  /* The least the rest can cost from each place, whatever the weight turns out to be. */
  const rest = Float64Array.from(easy);
  for (let p = n - 1; p >= 0; p -= 1) rest[p] = Math.min(rest[p], rest[p + 1]);
  for (const f of fronts) {
    let atBest = Infinity;
    for (let p = 0; p <= n; p += 1) atBest = Math.min(atBest, f.row[p] + rest[p]);
    if (atBest + extra - 0.15 > bar + BEHIND) continue;
    const byLean = WEIGHTS.map((w) => ({ w, lean: extra + weightLean(w, f.lift.last) })).sort((a, b) => a.lean - b.lean);
    for (const { w, lean } of byLean) {
      if (lean > bar + BEHIND) break;
      const plain = least(weightSounds(w).map((s) => walk(f.row, s, heard)));
      const said = least([plain, walk(plain, codes(SOUND.pounds), heard)]);
      let hope = Infinity;
      for (let p = 0; p <= n; p += 1) hope = Math.min(hope, said[p] + easy[p]);
      if (hope + lean > bar + BEHIND) continue;
      const row = least([said, ...joins.map((j) => walk(said, j, heard))]);
      for (const t of tails) {
        let cost = Infinity;
        for (let p = 0; p <= n; p += 1) if (row[p] + t.row[p] < cost) cost = row[p] + t.row[p];
        cost += lean + (f.lift.lastReps ? LEAN.reps * Math.min(8, Math.abs(t.reps - f.lift.lastReps)) : 0);
        if (cost > bar + BEHIND) continue;
        if (cost < bar) bar = cost;
        const key = `${f.lift.name}|${w}|${t.reps}|${t.rpe}`;
        if (!(best.get(key)?.cost <= cost)) best.set(key, { lift: f.lift.name, named: f.named, weight: w, reps: t.reps, rpe: t.rpe, cost });
      }
    }
  }
  return bar;
}

/** Ahead by this much: safe to log straight away. */
export const SURE = 1;
