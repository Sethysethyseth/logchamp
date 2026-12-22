/* The LogChamp city at night, and the two arenas that stand in it. Everything
 * is drawn in the arena's own nine palette steps (0..8), so any accent relights
 * it. Pure: no DOM, the same input always gives the same picture. */
import { BAY, CROWN, FONT } from "./pix.js";
import { project } from "./room.js";

const hash = (x, y) => {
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
  const text = (str, x, y, v, z = 1) => {
    for (const ch of String(str)) {
      const q = FONT[ch];
      if (q) for (let i = 0; i < 15; i++) if (q[i] === "1") rect(x + (i % 3) * z, y + ((i / 3) | 0) * z, z, z, v);
      x += 4 * z;
    }
  };
  const crown = (cx, y, z, v = 7) => CROWN.forEach((r, b) => [...r].forEach((c, a) => c === "#" && rect(cx - 4.5 * z + a * z, y + b * z, z, z, b < 1 ? 8 : v)));
  return { set, rect, dith, text, crown };
}

/* ---------- sky ---------- */

/** Night sky down to `base`: dithered glow behind the skyline, stars, and a moon that is a weight plate. */
export function sky(pix, base, { lit = 1, cx = pix.w / 2, moon = true } = {}) {
  const P = pen(pix);
  for (let y = 0; y < pix.h; y++) {
    for (let x = 0; x < pix.w; x++) {
      const up = clamp(1 - (base - y) / (base * 0.95));
      const near = clamp(1 - Math.abs(x - cx) / (pix.w * 0.85));
      P.dith(x, y, 0.12 + up * up * (0.9 + 0.6 * near + 2.5 * near * near * lit));
    }
  }
  for (let i = 0; i < pix.w * 0.32; i++) {
    const x = Math.floor(hash(i, 3) * pix.w);
    const y = Math.floor(hash(i, 9) * base * 0.62);
    P.set(x, y, hash(i, 5) < 0.2 ? 6 : 3);
  }
  if (moon) plateMoon(P, Math.round(pix.w * 0.6), Math.max(18, base - 118), 13);
}

function plateMoon(P, cx, cy, r) {
  for (let j = -r - 7; j <= r + 7; j++) {
    for (let i = -r - 7; i <= r + 7; i++) {
      const d = hyp(i + 0.5, j + 0.5);
      if (d > r) continue;
      const k = (-i * 0.5 - j * 0.7) / r;
      const v = d < 2.4 ? 0.4 : d < 4.6 ? 6.4 + k : d > r - 2.4 ? 6.6 + k * 1.4 : d > r - 4 ? 3.6 : 4.8 + k * 1.2;
      P.dith(cx + i, cy + j, v);
    }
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

/** The skyline standing on `base`. `wave(x, y, r)` says whether a window is lit yet; `size` scales the heights. */
export function skyline(pix, base, { wave = () => true, size = 1, layers = [0, 1, 2] } = {}) {
  const P = pen(pix);
  const copies = Math.max(1, Math.ceil(pix.w / 300));
  const span = pix.w / copies;
  for (const layer of layers) {
    for (let c = 0; c < copies; c++) {
      PLAN.forEach(([kind, at, w, h, l, stand = 0], i) => {
        if (l !== layer) return;
        const x = Math.round(c * span + at * span - w / 2);
        const tall = Math.round(h * size * (c % 2 ? 0.88 : 1));
        const foot = base - Math.round(stand * size * (c % 2 ? 0.88 : 1));
        const o = { wave, share: [0.3, 0.42, 0.46][l] };
        if (stand) KINDS.block(P, { x: x - 2, w: w + 4, top: foot, base, v: 2, on: 5, seed: i * 3 + 2 }, o);
        KINDS[kind](P, { x, w, top: base - tall, base: foot, v: [1, 2, 2][l], on: [4, 6, 6][l], seed: i + 1 + c * 17 }, o);
      });
    }
    if (layer < 2) for (let x = 0; x < pix.w; x++) for (let y = base - 26; y < base; y++) if ((x + y) % 2 && hash(x, y) < clamp((y - base + 26) / 30)) P.set(x, y, layer + 1);
  }
}

/* ---------- scene 1: the arena with its roof off ---------- */

/** For each fine column, the first row that belongs to the bowl (rim of the far stands), or Infinity. */
export function rimLine(w, seat, GS) {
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

/* ---------- scene 2: the arena from the street ---------- */

/** The front of the arena on ground line `g`. Returns the crown's perch and the doorway. */
export function arenaFront(pix, g, { lit = 1, sign = 1, beam = 1, sway = 0, cx = pix.w / 2 } = {}) {
  const P = pen(pix);
  const w = 168;
  const x0 = Math.round(cx - w / 2);
  const wall = 54;
  const top = g - wall;
  // two searchlights behind the roof
  if (beam > 0) {
    for (const s of [-1, 1]) {
      const bx = cx + s * 52;
      const by = top - 8;
      const a = s * (0.34 + Math.sin(sway + s) * 0.1);
      for (let y = 0; y < by; y++) {
        const d = by - y;
        const m = bx + Math.tan(a) * d;
        const half = 1.5 + d * 0.075;
        for (let x = Math.floor(m - half); x <= m + half; x++) {
          const k = (1 - Math.abs(x - m) / half) * (1 - d / (by * 1.15)) * beam;
          const at = x >= 0 && x < pix.w ? pix.data[y * pix.w + x] : 9;
          if (at < 3 && k * 1.9 > BAY[(y & 3) * 4 + (x & 3)]) P.set(x, y, at + 1);
        }
      }
    }
  }
  // the domed roof, ribbed
  for (let j = 0; j < 26; j++) {
    const half = (w / 2) * Math.sqrt(1 - (1 - (j + 1) / 27) ** 2) * 0.96;
    for (let i = -Math.floor(half); i <= half; i++) {
      const rib = Math.abs(((i / half) * 6) % 1) < 0.1;
      P.dith(cx + i, top - 26 + j, j === 0 ? 5 : rib ? 1 : 2 + 1.3 * (1 - Math.abs(i / half + 0.3)) + 0.4);
    }
    P.set(cx - half, top - 26 + j, 5);
    P.set(cx + half, top - 26 + j, 4);
  }
  P.rect(x0 - 3, top, w + 6, 4, 4);
  P.rect(x0 - 3, top, w + 6, 1, 7);
  // the wall and its arches
  P.rect(x0, top + 4, w, wall - 4, 2);
  const door = { x: cx, y: g - 12, w: 16, h: 24 };
  for (let k = -5; k <= 5; k++) {
    if (Math.abs(k) < 2) continue;
    const ax = cx + k * 15;
    const on = lit > Math.abs(k) / 7;
    for (let j = 0; j < 30; j++) {
      const cut = j < 5 ? 5 - Math.round(Math.sqrt(25 - (5 - j) ** 2)) : 0;
      for (let i = -5 + cut; i < 5 - cut; i++) P.dith(ax + i, g - 32 + j, on ? 3.2 + (j / 30) * 2.6 - Math.abs(i) * 0.12 : 0.6);
    }
    P.rect(ax - 7.5, top + 4, 1, wall - 4, 4);
  }
  // the way in: three doors standing open
  P.rect(cx - 26, g - 38, 52, 38, 3);
  P.rect(cx - 26, g - 38, 52, 1, 6);
  for (const dx of [-16, 0, 16]) {
    const h = dx ? 24 : 29;
    P.rect(cx + dx - 6, g - h, 12, h, 1);
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < 10; i++) P.dith(cx + dx - 5 + i, g - h + 1 + j, lit > 0.05 ? 4.6 + 3 * lit * (j / h) + (dx ? 0 : 0.8) : 1);
  }
  // the lettering
  const word = "LOGCHAMP";
  const sw = word.length * 12 + 5;
  P.rect(cx - sw / 2, top - 2, sw, 21, 4);
  P.rect(cx - sw / 2 + 1, top - 1, sw - 2, 19, 0);
  word.split("").forEach((ch, i) => P.text(ch, cx - sw / 2 + 4 + i * 12, top + 1, sign * 9 > i ? 8 : 2, 3));
  // crown stand
  P.rect(cx - 9, top - 29, 18, 3, 5);
  P.rect(cx - 9, top - 29, 18, 1, 7);
  // steps and the light that falls out of the doors
  for (let j = 0; j < 4; j++) P.rect(cx - 32 - j * 4, g + j * 2, 64 + j * 8, 2, j % 2 ? 2 : 4);
  for (let y = g; y < pix.h; y++) {
    for (let x = 0; x < pix.w; x++) {
      if (y < g + 8 && Math.abs(x - cx) < 32 + ((y - g) >> 1) * 4) continue;
      const d = y - g;
      const glow = Math.max(0, 1 - Math.abs(x - cx) / (30 + d * 1.1)) * Math.max(0, 1 - d / 95) * lit;
      P.dith(x, y, 0.5 + glow * 3.4 + ((d % 13 === 0 || (x - cx) % (12 + (d >> 3)) === 0) && d < 60 ? 0.35 : 0));
    }
  }
  // people on their way in
  for (let i = 0; i < 9; i++) {
    const px = Math.round(cx + (hash(i, 4) - 0.5) * 96);
    const py = Math.round(g + 9 + hash(i, 8) * 15);
    P.rect(px, py - 7, 3, 7, 0);
    P.rect(px, py - 10, 3, 3, 0);
    P.set(px + (px < cx ? 2 : 0), py - 10, 5);
    P.set(px + (px < cx ? 2 : 0), py - 6, 3);
  }
  return { crown: { x: cx, y: top - 41, z: 2 }, door };
}
