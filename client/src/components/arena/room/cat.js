/* The cat on History's wall (keepsakes.js, week 2). Tapped, it does a
 * backflip and is pleased with itself. Picked up and let go, it falls on
 * someone, fights them, and jumps back up (Seth, Dec 23). Pure: fine pixels
 * and ms in, `set(x, y, step)` paints one pixel. */
const TRICK_MS = 2300;
/* The box it sits in, outline included, from its own corner: x, y, w, h. */
export const CAT_BOX = [-1, -1, 11, 9];

const SIT = ["#...#....", "#####....", "#o#o#....", "#####....", ".####...#", ".#####..#", ".######.#", ".#######."];
const PLEASED = ["#...#....", "#####....", "#c#c#....", "#####....", ".####....", ".#####.#.", ".######.#", ".#######."];
const WAG = ["#...#....", "#####....", "#c#c#....", "#####....", ".####....", ".#####...", ".######..", ".########"];
const CROUCH = [".........", ".........", ".........", "#...#....", "#####....", "#o#o####.", "########.", "########."];
const LEAP = ["#.#.....#", "###....#.", "#o##..##.", "########.", ".#######.", ".##..##..", "##....##.", "........."];
const HELD = ["..#.#....", "..###...#", "..o#o..#.", "..###.#..", ".######..", "#.###.#..", "..###....", ".#...#..."];
const HELD_KICK = ["..#.#....", "..###..#.", "..o#o...#", "..###..#.", "#######..", "..###..#.", "..###....", "..#.#...."];
const HEAD = ["#.#", "###", "o#o", "###"];
const HEART = [".#.#.", "#####", "#####", ".###.", "..#.."];
const INK = { "#": 8, o: 0, c: 4 };

/* A quarter turn, backwards. */
const turned = (rows) => [...rows[0]].map((_, i) => rows.map((row) => row[row.length - 1 - i] ?? ".").join(""));

function paint(set, rows, x, y, ink) {
  const dots = [];
  rows.forEach((row, j) => [...row].forEach((c, i) => c !== "." && dots.push([x + i, y + j, ink(c)])));
  for (const [a, b] of dots) for (const [i, j] of [[-1, 0], [1, 0], [0, -1]]) set(a + i, b + j, 0);
  for (const [a, b, v] of dots) set(a, b, v);
}

/** The cat with its corner at x, y: sitting, or `t` (0 to 1) through its backflip. */
export function drawCat(set, x, y, t = null) {
  const cat = (rows, dy = 0) => paint(set, rows, x, y + dy, (c) => INK[c]);
  if (t == null) return cat(SIT);
  if (t < 0.1 || (t >= 0.45 && t < 0.52)) return cat(CROUCH);
  if (t < 0.45) {
    const p = (t - 0.1) / 0.35;
    let rows = LEAP;
    for (let i = 0; i < Math.min(4, Math.floor(p * 5)); i++) rows = turned(rows);
    return cat(rows, -Math.round(4 * 27 * p * (1 - p)));
  }
  cat(Math.floor(t * 18) % 2 ? PLEASED : WAG);
  const p = (t - 0.52) / 0.48;
  return paint(set, HEART, x + 1, y - 8 - Math.round(p * 7), () => (p > 0.85 ? 6 : 8));
}

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const GRAVITY = 0.0008;
const FIGHT_MS = 1700;
const LEAP_MS = 700;
const SMUG_MS = 1100;

/** Who it lands on, let go with its corner at x, y: the next one below, or anyone below when it falls from over the stands. */
export function pickVictim(crowd, x, y, luck = 0) {
  const [cx, feet] = [x + 4, y + 8];
  const below = crowd.filter(([, hy]) => hy > feet - 3);
  const pool = below.length ? below : crowd;
  if (!pool.length) return null;
  const off = Math.max(6, Math.min(...pool.map(([hx]) => Math.abs(hx - cx))));
  const under = pool.filter(([hx]) => Math.abs(hx - cx) <= off).sort((a, b) => a[1] - b[1]);
  const over = crowd.every(([, hy]) => hy > feet);
  return under[over ? Math.min(under.length - 1, Math.floor(luck * under.length)) : 0];
}

/* A cloud of dust with a cat in it. */
function brawl(set, [vx, vy], ms) {
  const beat = Math.floor(ms / 75);
  const puffs = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + hash(beat, i);
    return [vx + Math.cos(a) * (4 + hash(i, beat) * 3), vy + 1 + Math.sin(a) * (3 + hash(beat, i + 9) * 2), 3 + Math.floor(hash(i + 3, beat) * 2)];
  });
  const blob = (grow, ink) => {
    for (const [px, py, r] of puffs) {
      const q = r + grow;
      for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q) set(Math.round(px) + i, Math.round(py) + j, ink(i, j, r));
    }
  };
  blob(1, () => 0);
  blob(0, (i, j, r) => (i + j < -r * 0.5 ? 7 : i + j > r * 0.7 ? 4 : 6));
  // it keeps coming up for more
  const side = Math.floor(beat / 3) % 2 ? 1 : -1;
  if (beat % 3) paint(set, HEAD, Math.round(vx) + side * 6 - 1, Math.round(vy) - 6 - (beat % 2), (c) => INK[c]);
  // an arm, and stars
  const arm = Math.round(vx) - side * 7;
  for (let i = 0; i < 4; i++) set(arm - side * i, Math.round(vy) - i + (beat % 2), 7);
  for (let i = 0; i < 4; i++) {
    const p = ((ms + i * 137) % 550) / 550;
    const a = -Math.PI * (0.1 + 0.8 * hash(i, Math.floor((ms + i * 137) / 550)));
    const [x, y] = [Math.round(vx + Math.cos(a) * (6 + p * 13)), Math.round(vy + Math.sin(a) * (5 + p * 11))];
    for (const [q, w] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) if (p < 0.7 || (!q && !w)) set(x + q, y + w, 8);
  }
}

/* What is left of them sees stars. */
function dizzy(set, [vx, vy], ms) {
  for (let i = 0; i < 3; i++) {
    const a = ms / 160 + (i * Math.PI * 2) / 3;
    const [x, y] = [Math.round(vx + Math.cos(a) * 5), Math.round(vy - 3 + Math.sin(a) * 1.6)];
    set(x, y, 8);
    if (Math.sin(a) > 0) set(x + 1, y, 8);
  }
}

/**
 * The cat and what it is up to. `home` is where it sits; `crowd` the heads
 * [x, y] of the people it may land on. Call `step(now)` each frame, then
 * `draw(set)` while `busy()`; the caller clears its spot on the wall.
 */
export function makeCat() {
  let mode = null; // trick | held | fall | fight | leap | smug
  let t0 = 0;
  let now = 0;
  let dur = 1;
  let home = { x: 0, y: 0 };
  let at = { x: 0, y: 0 };
  let from = at;
  let victim = null;
  const start = (next, ms, time) => {
    mode = next;
    t0 = time;
    now = time;
    dur = ms;
    from = { ...at };
  };
  const through = () => Math.max(0, Math.min(1, (now - t0) / dur));
  return {
    busy: () => mode !== null,
    mode: () => mode,
    trick(time, spot) {
      if (mode) return;
      home = at = { x: spot.x, y: spot.y };
      start("trick", TRICK_MS, time);
    },
    /** Picked up by the scruff: `x`, `y` is the finger. */
    grab(time, spot, x, y) {
      if (mode && mode !== "smug" && mode !== "trick") return false;
      home = { x: spot.x, y: spot.y };
      start("held", 1, time);
      this.drag(x, y);
      return true;
    },
    drag(x, y) {
      if (mode === "held") at = { x: Math.round(x) - 3, y: Math.round(y) - 12 };
    },
    /** Let go. Next to its own spot it just sits down again. */
    drop(time, crowd, luck = Math.random()) {
      if (mode !== "held") return;
      victim = Math.hypot(at.x - home.x, at.y - home.y) < 12 ? null : pickVictim(crowd, at.x, at.y, luck);
      if (victim) start("fall", Math.max(140, Math.sqrt((2 * Math.max(0, victim[1] - 6 - at.y)) / GRAVITY)), time);
      else if (Math.hypot(at.x - home.x, at.y - home.y) < 12) mode = null;
      else start("leap", LEAP_MS, time);
    },
    stop() {
      mode = null;
    },
    /** On to `time`. Returns the mode it just went into, if it did. */
    step(time) {
      now = time;
      if (!mode) return null;
      const p = through();
      if (mode === "held") return null;
      if (mode === "fall") at = { x: Math.round(from.x + (victim[0] - 4 - from.x) * p), y: Math.round(from.y + (victim[1] - 6 - from.y) * p * p) };
      if (mode === "leap") {
        const over = Math.max(0, from.y - home.y) * 0.25 + 22;
        at = { x: Math.round(from.x + (home.x - from.x) * p), y: Math.round(from.y + (home.y - from.y) * p - over * 4 * p * (1 - p)) };
      }
      if (p < 1) return null;
      if (mode === "fall") start("fight", FIGHT_MS, time);
      else if (mode === "fight") start("leap", LEAP_MS, time);
      else if (mode === "leap") {
        at = { ...home };
        start("smug", SMUG_MS, time);
      } else mode = null;
      return mode;
    },
    draw(set) {
      const cat = (rows) => paint(set, rows, at.x, at.y, (c) => INK[c]);
      const ms = now - t0;
      if (mode === "trick") drawCat(set, home.x, home.y, through());
      else if (mode === "held") cat(Math.floor(ms / 130) % 2 ? HELD_KICK : HELD);
      else if (mode === "fall") cat(Math.floor(ms / 70) % 2 ? LEAP : turned(turned(turned(LEAP))));
      else if (mode === "fight") brawl(set, victim, ms);
      else if (mode === "leap") {
        if (victim) dizzy(set, victim, ms);
        let rows = LEAP;
        for (let i = 0; i < Math.min(4, Math.floor(through() * 5)); i++) rows = turned(rows);
        cat(rows);
      } else if (mode === "smug") {
        if (victim && ms < 800) dizzy(set, victim, ms + LEAP_MS);
        cat(ms < 110 ? CROUCH : Math.floor(ms / 130) % 2 ? PLEASED : WAG);
      }
    },
  };
}
