/* What a streak adds to History's stands (Seth, Dec 23): one thing for each
 * week in a row, ten in all, then a giant at a full year. All of it stays (the
 * longest streak counts, so a missed week takes nothing away). An easter egg:
 * nothing announces it.
 * Drawn on the fine picture (GS per room pixel), behind the board and the
 * crowd. Pure: no DOM, the same input always gives the same picture. */
import { BAY } from "./pix.js";
import { GS } from "./room.js";

/* In the order they come. From `roof` on, the stands are under the night sky. */
export const KEEPSAKES = ["pennants", "cat", "flags", "roof", "moon", "city", "blimp", "star", "planet", "finale"];
export const YEAR = 52; // the week the giant comes
export const ROOF = KEEPSAKES.indexOf("roof") + 1; // the week the roof opens

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const BLIMP = [
  "......#########.........",
  "...###############...##.",
  ".####################.##",
  "######################..",
  ".####################.##",
  "...###############...##.",
  "......#########.........",
  ".........ooooo..........",
];
const CAT = ["#...#....", "#####....", "#o#o#....", "#####....", ".####...#", ".#####..#", ".######.#", ".#######."];

/** The longest streak as far as the picture cares: it changes at 1 to 10 weeks and at a year. */
export const keepsakeWeeks = (best) => (best >= YEAR ? YEAR : Math.max(0, Math.min(best || 0, KEEPSAKES.length)));

/**
 * @param pix the fine picture, changed in place
 * @param weeks how many weeks' things to draw, from keepsakeWeeks
 * @param rim x -> the top of the wall behind the last row; deck: x -> where the sky ends (fine pixels)
 * @param posts the lamp posts: [{ x, y }], x to the pixel, from y down (fine pixels)
 */
export function drawKeepsakes(pix, { weeks, rim, deck, posts }) {
  const { w: W, data } = pix;
  const mid = W / 2;
  const dy = deck(mid) - 64; // everything below is placed as on a view whose sky is 64 deep:
  // the arena over a page, where they are seen most. The full view has more sky above.
  const giant = weeks >= YEAR;
  const has = (name) => weeks > KEEPSAKES.indexOf(name);
  const put = (x, y, v) => {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < W && y < pix.h) data[y * W + x] = v;
  };
  // things in the sky pass behind the upper deck and the lamps
  const far = (x, y, v) => {
    if (y < deck(x) && !posts.some((p) => x >= p.x - 7 && x < p.x + 9 && y >= p.y)) put(x, y, v);
  };
  const shape = (rows, x, y, ink, set = sky) =>
    rows.forEach((row, j) => [...row].forEach((c, i) => c !== "." && set(Math.round(x) + i, Math.round(y) + j, ink(c, i, j))));
  const sky = (x, y, v) => far(x, y + dy, v);
  const disc = (cx, cy, r, ink) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) sky(Math.round(cx) + x, Math.round(cy) + y, ink(x, y));
  };

  if (has("roof")) {
    for (let x = 0; x < W; x++) {
      const end = deck(x);
      for (let y = 0; y < end; y++) {
        const v = 0.2 + 1.9 * (y / end) ** 2;
        const lo = Math.floor(v);
        far(x, y, v - lo > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo);
      }
      put(x, end, 5); // the edge the roof left
      put(x, end + 1, 3);
    }
    const n = Math.round((W * deck(mid)) / 218);
    for (let i = 0; i < n; i++) {
      const g = hash(i, 5);
      far(hash(i, 1) * W, hash(i, 2) * deck(mid), g < 0.2 ? 8 : g < 0.55 ? 6 : 4);
    }
  }

  // the moon and the planet: in the sky, or on the giant's bar
  const moon = (cx, cy, r) => {
    disc(cx, cy, r + 3, (x, y) => (x * x + y * y > (r + 1) ** 2 && (x + y) & 1 ? 3 : 2));
    disc(cx, cy, r, (x, y) => ((x + 4) ** 2 + (y + 3) ** 2 > r * r * 1.15 ? 6 : 8));
    for (const [x, y, c] of [[-5, -4, 3], [3, 3, 2], [-3, 6, 1], [4, -6, 1]]) disc(cx + x, cy + y, c, (a, b) => (a + b < 0 ? 5 : 6));
  };
  const planet = (cx, cy, r) => {
    const ring = (front) => {
      for (let a = 0; a < 160; a++) {
        const t = (a / 160) * Math.PI * 2;
        if (Math.sin(t) > 0 === front) sky(Math.round(cx + Math.cos(t) * r * 1.9), Math.round(cy + Math.sin(t) * r * 0.45 - Math.cos(t) * r * 0.45), 8);
      }
    };
    ring(false);
    disc(cx, cy, r, (x, y) => (x + y > r * 0.7 ? 4 : (y + 20) % 4 === 0 ? 5 : 6));
    ring(true);
  };
  if (has("moon") && !giant) moon(mid - 70, 24, 13);
  if (has("planet") && !giant) planet(mid + 84, 15, 6);

  if (has("star")) {
    const sx = giant ? mid - 92 : mid + 42;
    for (let i = 0; i < 26; i++) {
      const v = i < 3 ? 8 : i < 9 ? 7 : i < 17 ? 5 : 3;
      sky(sx + i, 24 - i * 0.7, v);
      if (i < 9) sky(sx + i, 25 - i * 0.7, v - 1);
    }
    for (const [x, y] of [[-1, 0], [0, -1], [0, 1], [1, 0], [-2, 0], [0, 2], [0, -2]]) sky(sx + x, 24 + y, 8);
  }

  if (has("city")) {
    let i = 0;
    for (let x = -6; x < W; i += 1) {
      const wide = 9 + Math.floor(hash(i, 61) * 8);
      const tall = 7 + Math.floor(hash(i, 62) * 13);
      const base = Math.max(deck(x), deck(x + wide)) + 1;
      const top = Math.min(deck(x), deck(x + wide)) - tall;
      for (let a = 0; a < wide; a++) {
        for (let y = top; y < base; y++) {
          const pane = a > 1 && a < wide - 2 && a % 3 !== 1 && (y - top) % 4 === 2;
          far(x + a, y, y === top || a === 0 ? 4 : pane && hash(x + a, y) < 0.55 ? 7 : 2);
        }
      }
      // some roofs are gym gear: a kettlebell, a stack of plates
      const m = x + (wide >> 1);
      if (i % 4 === 1) shape([".###.", "#...#", "#...#", ".###.", "#####", "#####", ".###."], m - 2, top - 7, () => 4, far);
      else if (i % 4 === 3) shape(["..#..", ".###.", ".....", "#####", "....."], m - 2, top - 5, () => 4, far);
      x += wide + 1;
    }
  }

  if (giant) {
    // over the city: a lifter the size of the sky, the moon and the planet on the bar.
    const inside = (x, y) => {
      const a = Math.abs(x + 0.5);
      if (y >= 24 && y < 43 && a < (y < 27 ? y - 19.5 : y > 38 ? 8 - (y - 38) * 0.7 : 8)) return y > 38 ? 5 : 4; // head and jaw
      if (a < 6 && y >= 40 && y < 46) return 3; // neck
      if (a >= 36 && a < 47 && y >= 48 && y < 64) return 5; // forearms, up to the bar
      if (((a - 41) / 7) ** 2 + ((y - 45) / 4.5) ** 2 <= 1) return 6; // fists
      if (((a - 30) / 11) ** 2 + ((y - 57) / 10) ** 2 <= 1) return 5; // shoulders
      if (y >= 43 + a * 0.22 && a < 30 - Math.max(0, y - 62) * 0.35) return a < 1 || (y > 66 && (y - 66) % 9 < 1 && a < 13) ? 2 : 4; // chest and belly
      return 0;
    };
    const at = (x, y, v) => sky(mid + x, y, v);
    for (let y = 22; y < 68; y++) {
      for (let x = -52; x < 52; x++) {
        const v = inside(x, y);
        if (v) at(x, y, !inside(x, y - 1) || !inside(x - 1, y) ? 7 : v);
        else if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1)) at(x, y, 0);
      }
    }
    for (const q of [-1, 1]) {
      for (let a = 2; a < 6; a++) at(q < 0 ? -a - 1 : a, 32 + (a < 3 ? 1 : 0), 8); // eyes
      for (let a = 9; a < 72; a++) if (a < 35 || a > 47) for (let y = 0; y < 4; y++) at(q < 0 ? -a - 1 : a, 43 + y, [8, 6, 5, 0][y]);
      for (let y = 38; y < 51; y++) for (let a = 52; a < 55; a++) at(q < 0 ? -a - 1 : a, y, a === 52 ? 8 : 6); // collars
    }
    moon(mid - 72, 45, 16);
    planet(mid + 74, 45, 12);
  }

  if (has("blimp")) {
    const [x, y] = giant ? [mid + 58, 8] : [mid + 56, 32];
    shape(BLIMP, x - 1, y - 1, () => 0);
    shape(BLIMP, x + 1, y + 1, () => 0);
    shape(BLIMP, x, y, (c, i, j) => (c === "o" ? 8 : j < 2 ? 7 : j < 4 ? 6 : j === 4 ? 5 : 4));
  }

  if (has("finale")) {
    // a crown in the stars, over the board's own
    const at = giant ? [[-13, 8], [-9, 24], [9, 24], [13, 8], [6, 15], [0, 4], [-6, 15]] : [[-26, 12], [-20, 34], [20, 34], [26, 12], [11, 22], [0, 6], [-11, 22]];
    at.forEach(([x, y], i) => {
      const [x2, y2] = at[(i + 1) % at.length];
      const len = Math.hypot(x2 - x, y2 - y);
      for (let d = 4; d < len - 3; d += 2) sky(mid + x + ((x2 - x) * d) / len, y + ((y2 - y) * d) / len, 5);
    });
    for (const [x, y] of at) for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) sky(mid + x + a, y + b, 8);
    // and fireworks over both sides
    for (const [x, y, r] of [[-47, 46, 13], [44, 48, 10], [-94, 44, 9], [-128, 26, 15], [126, 30, 15], [-160, 48, 10], [162, 46, 11], [-62, -34, 15], [58, -22, 12], [6, -62, 17], [-84, -84, 11], [78, -78, 14]]) {
      if (giant && y > 0 && Math.abs(x) < 60) continue; // the bar is there
      for (let a = 0; a < 12; a++) {
        const t = (a / 12) * Math.PI * 2 + 0.13;
        for (let d = 3; d <= r; d += 2) sky(mid + x + Math.cos(t) * d, y + Math.sin(t) * d + (d * d) / 70, d > r - 3 ? 8 : d > r / 2 ? 7 : 5);
      }
    }
  }

  if (has("pennants")) {
    const gap = 9;
    for (let x = 0; x < W; x++) {
      const u = (((x - mid) % 45) + 45) % 45;
      const y = rim(x) + 1 + Math.round(3 * (1 - ((u - 22.5) / 22.5) ** 2));
      put(x, y, 6);
      const i = Math.floor((x - mid) / gap);
      const a = x - mid - i * gap;
      const deep = 6 - Math.abs(Math.floor(a) - 3) * 2;
      for (let d = 1; a < 7 && d <= deep; d++) put(x, y + d, i & 1 ? 7 : 5);
    }
  }

  if (has("flags")) {
    for (const side of [-1, 1]) {
      const x = Math.round(mid + side * 95);
      const foot = rim(x);
      const top = foot - 25;
      for (let y = top; y < foot; y++) for (const a of [0, 1]) put(x + a, y, a ? 4 : 6);
      for (let a = 0; a < 17; a++) {
        const wave = Math.round(Math.sin(a / 2.6) * 1.2);
        for (let b = 0; b < 10; b++) put(side < 0 ? x + 2 + a : x - 1 - a, top + 1 + b + wave, b === 0 || b === 9 ? 5 : Math.cos(a / 2.6) > 0 ? 7 : 6);
      }
    }
  }

  if (has("cat")) {
    const x = Math.round(mid + 53);
    const y = rim(x) - CAT.length + 1;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) shape(CAT, x + a, y + b, () => 0, put);
    shape(CAT, x, y, (c) => (c === "o" ? 0 : 8), put);
  }
}

/** The 1,000th workout: confetti over a full house. */
export function drawConfetti(pix) {
  const n = Math.round((pix.w * pix.h) / 420);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i, 71) * pix.w);
    const y = Math.floor(hash(i, 72) * pix.h * 0.86);
    const v = 5 + Math.floor(hash(i, 73) * 4);
    const tall = hash(i, 74) < 0.5;
    for (let a = 0; a < 2; a++) {
      const [px, py] = tall ? [x, y + a] : [x + a, y];
      if (px < pix.w) pix.data[py * pix.w + px] = v;
    }
  }
}
