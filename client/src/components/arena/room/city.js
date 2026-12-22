/* The LogChamp city at night, which stands around the arena on the login screen:
 * towers made of gym gear and a moon that is a weight plate (it can be broken). Drawn in the
 * arena's own nine palette steps (0..8), so any accent relights it. Pure: no
 * DOM, the same input always gives the same picture.
 * Look of record: docs/design/mocks/login-city/ (open arena). */
import { BAY, CROWN } from "./pix.js";
import { GS, project } from "./room.js";

export const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const hyp = Math.hypot;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function pen(pix) {
  const set = (x, y, v) => {
    x |= 0; y |= 0;
    if (x >= 0 && y >= 0 && x < pix.w && y < pix.h) pix.data[y * pix.w + x] = v;
  };
  const rect = (x, y, w, h, v) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    for (let j = Math.max(0, y); j < Math.min(pix.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(pix.w, x + w); i++) pix.data[j * pix.w + i] = v;
  };
  const dith = (x, y, v) => {
    const lo = Math.floor(v);
    set(x, y, clamp(v - lo > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo, 0, 8));
  };
  /* `z` may be a fraction while the crown shrinks: cells share their edges, so no gaps open. */
  const crown = (cx, y, z, v = 7) => {
    const X = (a) => Math.round(cx + (a - 4.5) * z);
    const Y = (b) => Math.round(y + b * z);
    CROWN.forEach((r, b) => [...r].forEach((c, a) => c === "#" && rect(X(a), Y(b), X(a + 1) - X(a), Y(b + 1) - Y(b), b < 1 ? 8 : v)));
  };
  /* Any `#` picture in one colour, its top row at `y`, `z` pixels to a cell. */
  const art = (grid, cx, y, z, v) => {
    const X = (a) => Math.round(cx + (a - grid[0].length / 2) * z);
    const Y = (b) => Math.round(y + b * z);
    grid.forEach((r, b) => [...r].forEach((c, a) => c === "#" && rect(X(a), Y(b), X(a + 1) - X(a), Y(b + 1) - Y(b), v)));
  };
  return { set, rect, dith, crown, art };
}

/* ---------- sky ---------- */

/** Night sky down to `base`: dithered glow behind the skyline, and stars. */
export function sky(pix, base, { lit = 1, twinkle = 0 } = {}) {
  const P = pen(pix);
  const cx = pix.w / 2;
  const rows = Math.min(pix.h, Math.ceil(base));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < pix.w; x++) {
      const up = clamp(1 - (base - y) / (base * 0.95));
      const near = clamp(1 - Math.abs(x - cx) / (pix.w * 0.85));
      P.dith(x, y, 0.12 + up * up * (0.9 + 0.6 * near + 2.5 * near * near * lit));
    }
  }
  for (let i = 0; i < pix.w * 0.6; i++) {
    const x = Math.floor(hash(i, 3) * pix.w);
    const y = Math.floor(hash(i, 9) * base * 0.74);
    const m = hash(i, 5);
    const blink = hash(i, twinkle) < 0.12; // a few change every time the windows do
    P.set(x, y, m < 0.16 ? (blink ? 4 : 7) : blink ? 5 : 3);
    if (m > 0.05) continue;
    for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.set(x + a, y + b, blink ? 3 : 4); // the bright ones
  }
}

/* ---------- the moon ---------- */

/** Where the plate hangs over a skyline standing on `base`: middle and radius. */
export const moonAt = (w, base) => ({ x: Math.round(w * 0.75), y: Math.max(21, base - 120), r: 17 });

/* Everything below is in shares of the radius, from the plate's middle. The crown comes in from the lower left. */
const HIT = [-0.42, 0.3];
/* Each crack runs from the hit outwards; the first hit opens the first three. */
const CRACKS = [
  [HIT, [-0.12, 0.12], [0.02, -0.2], [0.3, -0.32], [0.42, -0.62], [0.62, -0.84]],
  [HIT, [-0.5, -0.02], [-0.36, -0.3], [-0.56, -0.56], [-0.5, -0.9]],
  [HIT, [-0.2, 0.52], [0.06, 0.56], [0.16, 0.98]],
  [[-0.12, 0.12], [0.24, 0.16], [0.44, 0.42], [0.86, 0.5]],
  [[0.3, -0.32], [0.62, -0.2], [1, -0.26]],
  [[-0.36, -0.3], [-0.12, -0.52], [-0.08, -1]],
];

/* The cracks' pixels, open to `k` of their length. */
function crackMap(r, from, to, k) {
  const out = new Set();
  for (const line of CRACKS.slice(from, to)) {
    const long = line.slice(1).reduce((n, p, i) => n + hyp(p[0] - line[i][0], p[1] - line[i][1]), 0);
    let left = long * k;
    for (let i = 1; i < line.length && left > 0; i++) {
      const [ax, ay] = line[i - 1];
      const [bx, by] = line[i];
      const len = hyp(bx - ax, by - ay);
      const part = Math.min(1, left / len);
      const n = Math.ceil(len * r * 2);
      for (let q = 0; q <= n * part; q++) {
        const x = Math.floor((ax + ((bx - ax) * q) / n) * r);
        const y = Math.floor((ay + ((by - ay) * q) / n) * r);
        out.add(`${x},${y}`);
        if (i < 3) out.add(`${x + 1},${y}`); // widest where it was hit
      }
      left -= len;
    }
  }
  return out;
}

/* Which side of the final break a spot is on: a jagged line down the first crack's way. */
const side = (x, y, r) => (x * 0.62 + y * 0.78) / r + 0.05 + 0.09 * (Math.abs((((x * 0.78 - y * 0.62) / r) * 3.1 + 9) % 2 - 1) - 0.5);

/**
 * The plate moon after `hits` crowns: 0 whole, 1 cracked, 2 a piece out of it, 3 in two halves.
 * `k` 0..1 is how far the last hit has got; `hot` whites it out for the flash.
 */
export function moon(pix, { x: cx, y: cy, r }, { hits = 0, k = 1, hot = false } = {}) {
  const P = pen(pix);
  const old = crackMap(r, 0, hits >= 3 ? 6 : hits === 2 ? 3 : 0, 1);
  const fresh = hits === 1 ? crackMap(r, 0, 3, k) : hits === 2 ? crackMap(r, 3, 6, k) : null;
  const cracked = (i, j) => old.has(`${i},${j}`) || Boolean(fresh?.has(`${i},${j}`));
  const bite = hits >= 3 ? 1 : hits === 2 ? k : 0;
  const plate = (i, j) => {
    const d = hyp(i + 0.5, j + 0.5);
    if (d > r) return -1;
    if (bite) {
      const b = hyp(i - HIT[0] * 1.55 * r, j - HIT[1] * 1.55 * r) / r;
      if (b < (0.42 + 0.08 * Math.sin(i * 1.9 + j * 1.3)) * bite) return -1;
    }
    if (hot) return 8;
    if (cracked(i, j)) return 0;
    const lift = cracked(i - 1, j - 1) ? 1.6 : 0; // the far lip of a crack catches the light
    const l = (-i * 0.5 - j * 0.7) / r;
    const v = d < r * 0.17 ? 0.3 : d < r * 0.31 ? 7 + l : d > r - 2.6 ? 7.2 + l * 1.4 : d > r - 4.2 ? 3.6 : 5.4 + l * 1.5;
    return Math.min(8, v + lift);
  };
  const gap = hits >= 3 ? k : 0;
  const reach = r + 8;
  for (const h of gap ? [-1, 1] : [0]) {
    const sx = Math.round(h * 4 * gap);
    const sy = Math.round(h * 5 * gap);
    for (let j = -reach; j <= reach; j++) {
      for (let i = -reach; i <= reach; i++) {
        if (h && side(i, j, r) * h <= 0) continue;
        const v = plate(i, j);
        if (v >= 0) P.dith(cx + i + sx, cy + j + sy, v);
      }
    }
  }
  // what came off hangs around
  if (hits >= 2) {
    const far = hits >= 3 ? 1 : k;
    [[-1.25, 0.55, 3, 2], [-1.05, 0.95, 2, 2], [-1.55, 0.2, 1, 1], [-0.75, 1.25, 1, 2], [-1.5, 0.95, 1, 1]].forEach(([a, b, w, h], i) => {
      P.rect(cx + HIT[0] * r + (a - HIT[0]) * r * far, cy + HIT[1] * r + (b - HIT[1]) * r * far, w, h, 6 - (i % 3));
    });
  }
}

/* ---------- buildings ---------- */

/* One lit window: on once the wave from the arena has passed it. */
function windows(P, x, y, w, h, o) {
  const { gx = 5, gy = 5, ww = 2, wh = 2, share = 0.42, seed = 1, on = 6, off = 1, wave } = o;
  for (let j = 3; j + wh < h; j += gy) {
    for (let i = 3; i + ww < w - 1; i += gx) {
      const r = hash(seed * 7 + i, seed * 3 + j);
      const lit = r < share && wave(x + i, y + j, r);
      P.rect(x + i, y + j, ww, wh, lit ? (r < share * 0.22 ? 8 : r < share * 0.6 ? on : on - 1) : off);
    }
  }
}

const KINDS = {
  block(P, b, o) {
    P.rect(b.x, b.top, b.w, b.base - b.top, b.v);
    P.rect(b.x, b.top, 1, b.base - b.top, b.v + 1);
    P.rect(b.x, b.top, b.w, 1, b.v + 1);
    windows(P, b.x, b.top, b.w, b.base - b.top, { ...o, seed: b.seed, on: b.on, off: Math.max(0, b.v - 1) });
    if (b.seed % 3 === 0) { P.rect(b.x + b.w / 2, b.top - 8, 1, 8, b.v + 1); P.set(b.x + b.w / 2, b.top - 9, 8); }
  },
  /* a tower of stacked bumper plates */
  stack(P, b, o) {
    const n = Math.max(4, Math.round((b.base - b.top) / 9));
    const hh = (b.base - b.top) / n;
    for (let i = 0; i < n; i++) {
      const k = clamp(0.45 + (i / n) * 0.75 - (i % 3 === 1 ? 0.12 : 0), 0.4, 1);
      const w = Math.round((b.w * k) / 2) * 2;
      const x = b.x + (b.w - w) / 2;
      const y = Math.round(b.top + i * hh);
      const h = Math.round(hh);
      P.rect(x + 1, y, w - 2, h - 1, b.v);
      P.rect(x, y + 1, w, h - 3, b.v);
      P.rect(x + 1, y, w - 2, 1, b.v + 2);
      P.rect(x, y + 1, 1, h - 3, b.v + 1);
      P.rect(x + 1, y + h - 1, w - 2, 1, 0);
      for (let q = 3; q < w - 3; q += 4) {
        const r = hash(b.seed + q, i * 13);
        if (r < 0.62 && o.wave(x + q, y, r)) P.rect(x + q, y + 3, 2, Math.max(1, h - 6), r < 0.16 ? 8 : b.on);
      }
    }
    P.rect(b.x + b.w / 2 - 1, b.top - 9, 2, 9, b.v + 1);
  },
  /* a dumbbell stood on its end */
  dumbbell(P, b, o) {
    const h = b.base - b.top;
    const head = Math.round(h * 0.3);
    const hw = Math.round(b.w * 0.36);
    const mid = b.x + (b.w - hw) / 2;
    P.rect(mid, b.top + head, hw, h - head, b.v);
    P.rect(mid, b.top + head, 1, h - head, b.v + 1);
    for (let y = b.top + head + 3; y < b.base - head; y += 4) P.rect(mid + 2, y, hw - 4, 1, o.wave(mid, y, 0.3) ? b.on - 1 : b.v - 1);
    for (const y of [b.top, b.base - head]) {
      for (let j = 0; j < head; j++) {
        const cut = Math.max(0, 4 - j, 5 - (head - j));
        P.rect(b.x + cut, y + j, b.w - cut * 2, 1, j === 0 ? b.v + 2 : b.v);
        P.set(b.x + cut, y + j, b.v + 1);
      }
      windows(P, b.x, y + 1, b.w, head, { ...o, seed: b.seed, share: 0.5, on: b.on, off: Math.max(0, b.v - 1) });
    }
  },
  /* a kettlebell: a round hall with its handle for a roof */
  bell(P, b, o) {
    const r = b.w / 2;
    const cx = b.x + r;
    const cy = b.base - r * 0.82;
    const top = cy - r * 1.62;
    for (let j = Math.floor(top); j < b.base; j++) {
      for (let i = Math.floor(b.x); i < b.x + b.w; i++) {
        const X = i + 0.5 - cx;
        const Y = j + 0.5 - cy;
        const body = hyp(X, Y) < r;
        const q = hyp(X / 0.72, (j - top - r * 0.62) / 1);
        const ring = j < cy - r * 0.55 && q < r * 0.72 && !(hyp(X / 0.72, j - top - r * 0.7) < r * 0.4 && j > top + r * 0.26);
        if (!body && !ring) continue;
        const k = (-X * 0.5 - Y * 0.75) / r;
        P.dith(i, j, clamp(b.v + 0.1 + (body ? k * 1.4 : 0.8), 0.6, 4));
      }
    }
    for (let j = -2; j <= 2; j++) {
      const w = Math.sqrt(Math.max(0, r * r - (j * 6) ** 2)) - 5;
      for (let i = -Math.floor(w / 5) * 5; i <= w - 2; i += 5) {
        const h = hash(b.seed + i, j);
        if (h < 0.7 && o.wave(cx + i, cy + j * 6, h)) P.rect(cx + i, cy + j * 6, 2, 3, h < 0.15 ? 8 : b.on);
      }
    }
  },
  /* a squat rack with its bar loaded, big as a crane */
  rack(P, b, o) {
    const h = b.base - b.top;
    for (const x of [b.x, b.x + b.w - 5]) {
      P.rect(x, b.top, 5, h, b.v);
      P.rect(x, b.top, 1, h, b.v + 1);
      for (let y = b.top + 4; y < b.base; y += 5) P.rect(x + 2, y, 1, 2, o.wave(x, y, hash(y, x)) ? b.on : 0);
    }
    P.rect(b.x, b.top, b.w, 4, b.v);
    P.rect(b.x, b.top, b.w, 1, b.v + 2);
    const y = Math.round(b.top + h * 0.34);
    P.rect(b.x - 12, y, b.w + 24, 2, b.v + 2);
    for (const s of [-1, 1]) {
      const at = (d, w, hh) => P.rect(s < 0 ? b.x - d - w : b.x + b.w + d, y + 1 - hh / 2, w, hh, b.v + 1);
      at(2, 4, 24);
      at(7, 3, 16);
    }
  },
};

/* What stands where, as shares of the width: [kind, middle, width, height, layer, height of the block it stands on]. */
const PLAN = [
  ["block", 0.04, 34, 66, 0], ["block", 0.19, 26, 84, 0], ["block", 0.33, 30, 72, 0], ["block", 0.47, 26, 92, 0], ["block", 0.62, 30, 78, 0], ["block", 0.76, 26, 70, 0], ["block", 0.93, 34, 82, 0],
  ["stack", 0.115, 34, 104, 1], ["bell", 0.335, 32, 84, 1, 56], ["dumbbell", 0.885, 30, 100, 1, 30], ["rack", 0.69, 32, 88, 1, 40],
  ["bell", 0.03, 38, 40, 2], ["block", 0.23, 24, 44, 2], ["block", 0.8, 24, 40, 2], ["bell", 0.985, 34, 40, 2],
];

/** The skyline standing on `base`. `wave(x, y, r)` says whether a window is lit yet. */
export function skyline(pix, base, { wave = () => true } = {}) {
  const P = pen(pix);
  const copies = Math.max(1, Math.ceil(pix.w / 300));
  const span = pix.w / copies;
  const fit = clamp((base - 74) / 104, 0.35, 1); // the city keeps a third of the picture for the stars and the moon
  for (const layer of [0, 1, 2]) {
    for (let c = 0; c < copies; c++) {
      PLAN.forEach(([kind, at, w, h, l, stand = 0], i) => {
        if (l !== layer) return;
        const x = Math.round(c * span + at * span - w / 2);
        const tall = Math.round(h * fit * (c % 2 ? 0.88 : 1));
        const foot = base - Math.round(stand * fit * (c % 2 ? 0.88 : 1));
        const o = { wave, share: [0.3, 0.42, 0.46][l] };
        if (stand) KINDS.block(P, { x: x - 2, w: w + 4, top: foot, base, v: 2, on: 5, seed: i * 3 + 2 }, o);
        KINDS[kind](P, { x, w, top: base - tall, base: foot, v: [1, 2, 2][l], on: [4, 6, 6][l], seed: i + 1 + c * 17 }, o);
      });
    }
    if (layer < 2) for (let x = 0; x < pix.w; x++) for (let y = base - 26; y < base; y++) if ((x + y) % 2 && hash(x, y) < clamp((y - base + 26) / 30)) P.set(x, y, layer + 1);
  }
}

/** The streets in front of the skyline, on a screen wider than the bowl: rows of lamps running into the dark. */
export function ground(pix, base, { lit = 1 } = {}) {
  const P = pen(pix);
  const cx = pix.w / 2;
  for (let y = Math.max(0, Math.round(base)); y < pix.h; y++) {
    const d = y - base;
    for (let x = 0; x < pix.w; x++) P.dith(x, y, 2 * (1 - d / 150) ** 2 * (d < 150) + 0.12);
  }
  for (let k = 0, d = 8; d < 190; k++, d += 9 + k * 5) {
    const y = base + d;
    const gap = 16 + d * 0.32; // nearer streets stand wider apart
    P.rect(0, y + 3, pix.w, 1, d < 90 ? 1 : 0);
    for (let i = -Math.ceil(cx / gap); i <= cx / gap; i++) {
      const x = cx + (i + 0.5) * gap;
      if (hash(i, k) > lit * 1.02) continue;
      P.rect(x, y, 1, 3, 2);
      P.rect(x, y - 1, 2, 1, d < 60 ? 5 : d < 120 ? 4 : 3);
    }
  }
}

/* ---------- the arena with its roof off ---------- */

/** For each fine column, the first row that belongs to the bowl (rim of the far stands), or Infinity. */
export function rimLine(w, seat) {
  const row = new Float32Array(w).fill(Infinity);
  const bend = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
  let p = null;
  for (let q = Math.PI * 0.86; q <= Math.PI * 2.14; q += 0.01) {
    const z = 86 * bend(Math.sin(q));
    const h = 54 * (z > 0 ? Math.max(0, 1 - z / 30) ** 1.4 : 1);
    const [x, y] = project(seat, 97 * bend(Math.cos(q)), h, z).map((v) => v * GS);
    if (p) {
      const n = Math.ceil(Math.abs(x - p[0])) + 1;
      for (let k = 0; k <= n; k++) {
        const i = Math.round(p[0] + ((x - p[0]) * k) / n);
        if (i >= 0 && i < w) row[i] = Math.min(row[i], p[1] + ((y - p[1]) * k) / n);
      }
    }
    p = [x, y];
  }
  return row;
}
