/* The arena as one room with depth, ported from the UI refresh preview
 * (docs/design/mocks/ui-refresh). Units are the old room's own pixels: x from
 * the platform's middle, y up, z toward you. A "seat" says where you watch
 * from: canvas size, tilt, turn, zoom, and the row the platform sits on.
 * Pure: no DOM, the same input always gives the same picture. */

import { BAY, CROWN, FONT } from "./pix.js";

/** Gear and figures are drawn on a picture this many times finer than the room. */
export const GS = 2;
/** How far the eye sits from the platform. */
export const HD = 210;
/** The platform: height, half width, half depth. */
export const PLAT = 2.5;
export const PX = 27;
export const PZ = 18;

/* `rows` is how far the platform's row sits above the canvas's bottom edge, so
   extra height goes to the dark upper stands and extra width to the sides. */
const SEATS = {
  home: { w: 100, h: 108, tilt: 30, zoom: 0.74, rows: 28, closed: true },
  analytics: { w: 100, h: 100, tilt: 30, zoom: 1, rows: 20.5, closed: true },
  best: { w: 98, h: 54, tilt: 24, zoom: 1.5, rows: 14, closed: false },
};

/** The camera of a named seat for a canvas of `w` x `h` room pixels. */
export function seat(name, { w, h, yaw = 0, zoom } = {}) {
  const s = SEATS[name];
  const height = h ?? s.h;
  return { w: w ?? s.w, h: height, tilt: s.tilt, yaw, zoom: zoom ?? s.zoom, oy: height - s.rows, closed: s.closed };
}

const mix = (a, b, t) => a + (b - a) * t;

/** The camera move's easing. */
export const glide = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** A seat part of the way from `a` to `b`; `t` is the eased fraction 0..1 (see `glide`). */
export function blendSeat(a, b, t) {
  return {
    w: Math.round(mix(a.w, b.w, t)),
    h: Math.round(mix(a.h, b.h, t)),
    tilt: mix(a.tilt, b.tilt, t),
    yaw: mix(a.yaw, b.yaw, t),
    zoom: mix(a.zoom, b.zoom, t),
    oy: mix(a.oy, b.oy, t),
    closed: a.closed && b.closed,
  };
}

/** How far up the lights are, `t` 0..1 into an entrance; a room already arrived stays lit. */
export const lights = (t, arrived = false) => (arrived ? 1 : 0.35 + 0.65 * (1 - (1 - t) ** 3));

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

function seatCam({ w: width, tilt, yaw, zoom: zm, oy }) {
  const p = (tilt * Math.PI) / 180;
  const w = (yaw * Math.PI) / 180;
  const sp = Math.sin(p);
  const cp = Math.cos(p);
  const sw = Math.sin(w);
  const cw = Math.cos(w);
  const mx = width / 2;
  return {
    sp,
    sw,
    oy,
    at(x, y, z) {
      const X = x * cw - z * sw;
      const Z = x * sw + z * cw;
      const d = (HD / Math.max(20, HD - (Z * cp + y * sp))) * zm;
      return [mx + X * d, oy - (y * cp - Z * sp) * d, d];
    },
    floor(i, j) {
      const u = (i - mx) / HD / zm;
      const v = (oy - j) / HD / zm;
      const dy = v * cp - sp;
      const dz = -v * sp - cp;
      if (dy >= -1e-4) return null;
      const t = (-HD * sp) / dy;
      const X = u * t;
      const Z = HD * cp + dz * t;
      return [X * cw + Z * sw, -X * sw + Z * cw];
    },
  };
}

/** A world point on the room picture: `[x, y, scale]`. */
export const project = (s, x, y, z) => seatCam(s).at(x, y, z);

function towerAt(C, side) {
  const [x, y] = C.at(side * 38, 0, 0);
  const [X, Y] = C.at(side * 38, 61, 0);
  return { x: Math.round((x + X) / 2), y: Math.round(y), Y: Math.round(Y) };
}

/** The two light towers, left then right, in room pixels: pole column, foot, head, and the three 1 x 2 lamps. */
export function towerLamps(s) {
  const C = seatCam(s);
  return [-1, 1].map((side) => {
    const { x, y, Y } = towerAt(C, side);
    return { x, base: y, top: Y, lamps: [0, 1, 2].map((k) => [x - 2 + k * 2, Y - 3]) };
  });
}

const RING = { a: 47, b: 36 };
const bend = (v, e) => Math.sign(v) * Math.abs(v) ** e;

/* The bowl: a rounded ring. Closed seats see it go all the way round, low at
   the front; the others look in over an open front. */
function ringPt(closed, r, q) {
  if (!closed) {
    if (q < Math.PI) return [-RING.a - r, (Math.PI - q) * 50];
    if (q > Math.PI * 2) return [RING.a + r, (q - Math.PI * 2) * 50];
  }
  return [(RING.a + r) * bend(Math.cos(q), 0.72), (RING.b + r) * bend(Math.sin(q), 0.72)];
}
const rise = (closed, z) => (closed && z > 0 ? Math.max(0, 1 - z / 30) ** 1.4 : 1);

/* The crowd never moves, so it is placed once per kind of bowl. */
const CROWDS = new Map();
function crowd(closed) {
  const had = CROWDS.get(closed);
  if (had) return had;
  const out = [];
  const q0 = closed ? Math.PI * 0.5 : Math.PI * 0.8;
  const q1 = closed ? Math.PI * 2.5 : Math.PI * 2.2;
  const row = (r, h, k, gap) => {
    let left = 0;
    let p = null;
    for (let q = q0; q < q1; q += 0.002) {
      const n = ringPt(closed, r, q);
      if (p) left += hyp(n[0] - p[0], n[1] - p[1]);
      p = n;
      if (left >= gap) {
        left = 0;
        out.push([n[0], h * rise(closed, n[1]), n[1], k, hash(Math.round(n[0] * 3) + k * 31, k + (n[1] > 0 ? 50 : 0))]);
      }
    }
  };
  for (let i = 0; i < 8; i++) row(3 + i * 5.5, 13 + i * 4.6, i, closed ? 3.3 : 2.6);
  for (let i = 0; i < 9; i++) row(56 + i * 5.5, 68 + i * 5.5, 10 + i, closed ? 4 : 3.2);
  CROWDS.set(closed, out);
  return out;
}

/* A hung board is as wide as asked, or wider when its two lines need it. */
function boardWidth(board) {
  const asked = board.w || 38;
  if (board.hide || board.rest) return Math.round(asked);
  return Math.round(Math.max(asked, 7 + 4 * Math.max(String(board.l1 ?? "").length, String(board.l2 ?? "").length)));
}

/**
 * Draw the whole room into `pix` (the seat's size).
 * - power 0..1 (a little over 1 is brighter than full), towers [left, right] 0..1, dim < 1 holds the room back.
 * - from: the first row anyone can see; rows above it are left as they were.
 * - board: { w, y, l1, l2, days: boolean[7], rest, bar, hide } or null.
 * Returns the board's rectangle `[x0, y0, x1, y1]`, or null without a board.
 */
export function drawRoom(pix, s, { power = 1, towers = [1, 1], board = null, dim = 1, from = 0 } = {}) {
  const C = seatCam(s);
  const { w: W, h: H, zoom: zm, closed } = s;
  const { sp } = C;
  const { data } = pix;
  const set = (x, y, v) => {
    x |= 0;
    y |= 0;
    if (x >= 0 && y >= 0 && x < pix.w && y < pix.h) data[y * pix.w + x] = v;
  };
  const put = (x, y, v) => set(Math.floor(x), Math.floor(y), Math.max(0, Math.min(8, v)));
  const R = (x, y, w, h, v) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, v);
  };
  const T = [towerAt(C, -1), towerAt(C, 1)];
  const L = (a, b, half, p, t) => {
    const [x, y] = t ? [t.x + 0.5, t.Y - 2] : C.at(...a);
    const [tx, ty] = C.at(...b);
    return { x, y, half, p, ax: tx - x, ay: ty - y, len: hyp(tx - x, ty - y) };
  };
  const li = [
    L(0, [0, 2, 0], 0.42, power * towers[0], T[0]),
    L(0, [0, 2, 0], 0.42, power * towers[1], T[1]),
    L([-38, 114, 0], [0, 2, 0], 0.1, 0.25 * power),
    L([38, 114, 0], [0, 2, 0], 0.1, 0.25 * power),
  ];
  const lamp = (towers[0] + towers[1]) / 2;
  const inRing = (x, z) => {
    const e = 2 / 0.72;
    return Math.abs(x / RING.a) ** e + Math.abs(z / RING.b) ** e;
  };
  const glow = 8 * Math.min(1, zm);

  /* floor, air, beams */
  for (let j = from; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i + 0.5;
      const y = j + 0.5;
      const f = C.floor(x, y);
      const on = f && (!closed && f[1] > 0 ? Math.abs(f[0]) < RING.a : inRing(f[0], f[1]) < 1);
      const k = Math.max(0, Math.min(1, (y - (C.oy - 110)) / 110));
      let v = 0.05 + 0.15 * k * k - (y > C.oy + 8 ? 0.008 * (y - C.oy - 8) : 0);
      let b = 0;
      for (const l of li) {
        const qx = x - l.x;
        const qy = y - l.y;
        const d = hyp(qx, qy);
        if (d < 1 || d > l.len * 1.3) continue;
        const g = Math.acos(Math.max(-1, Math.min(1, (qx * l.ax + qy * l.ay) / (d * l.len))));
        if (g < l.half) b += l.p * 0.62 * (1 - g / l.half) ** 1.3 * (1 - (0.35 * d) / l.len);
        v += l.p * 0.5 * Math.max(0, 1 - d / glow);
      }
      if (on) {
        const e = hyp(f[0] / 48, (f[1] - (closed ? 3 : 9)) / 35);
        v += b * 0.4 + Math.max(0, 1 - e) ** 1.2 * 1.18 * power * (0.35 + 0.65 * lamp) + 0.02;
      } else v += b * (1 - 0.25 * sp);
      v = Math.max(0, Math.min(0.999, v * dim)) * 7;
      const lo = Math.floor(v);
      set(i, j, v - lo > BAY[(j & 3) * 4 + (i & 3)] ? lo + 1 : lo);
    }
  }

  /* the bowl and its crowd */
  const q0 = closed ? Math.PI * 0.5 : Math.PI * 0.78;
  const q1 = closed ? Math.PI * 2.5 : Math.PI * 2.22;
  const dv = (v) => (dim < 0.8 ? Math.max(1, v - 1) : v);
  const ring = (r, h, v, h0) => {
    let p = null;
    for (let q = q0; q <= q1 + 0.01; q += 0.02) {
      const [x, z] = ringPt(closed, r, q);
      const g = Math.max(h > 1 && h < 20 ? 0.2 : 0, rise(closed, z));
      const a = C.at(x, h * g, z);
      const n = [a[0], a[1], h0 == null ? 0 : C.at(x, h0 * g, z)[1]];
      if (p) {
        const m = Math.ceil(Math.max(Math.abs(n[0] - p[0]), Math.abs(n[1] - p[1])) * 1.5) + 1;
        for (let k = 0; k <= m; k++) {
          const t = k / m;
          const X = p[0] + (n[0] - p[0]) * t;
          const Y = Math.round(p[1] + (n[1] - p[1]) * t);
          if (h0 == null) put(X, Y, dv(v));
          else for (let y = Y, e = Math.round(p[2] + (n[2] - p[2]) * t); y < e; y++) put(X, y, v);
        }
      }
      p = n;
    }
  };
  const all = crowd(closed);
  const wide = closed ? 0.85 : 1;
  for (const c of all) {
    if (c[3] < 10 || (closed && c[2] > 12)) continue;
    const [x, y] = C.at(c[0], c[1], c[2]);
    put(x, y, dv(c[4] < 0.08 ? 5 : c[4] < 0.35 ? 3 : 2));
  }
  // A wide screen sees past the ends of the back wall, so there the rim goes all the way round.
  if (!closed || zm > 0.9 || W > 130) {
    ring(50, 54, 2, 49);
    ring(50, 54, 4);
    ring(50, 49, 0);
  } else {
    let p = null;
    for (let q = Math.PI * 0.97; q <= Math.PI * 2.03; q += 0.015) {
      const [x, z] = ringPt(closed, 50, q);
      const a = C.at(x, 54, z);
      const b = C.at(x, 49, z);
      const X = a[0];
      if (p != null) {
        for (let u = Math.min(p, X); u <= Math.max(p, X) + 0.5; u += 0.5) {
          for (let y = Math.round(a[1]); y <= Math.round(b[1]); y++) {
            put(u, y, y === Math.round(a[1]) ? 4 : y === Math.round(b[1]) ? 0 : 2);
          }
        }
      }
      p = X;
    }
  }
  for (const c of all) {
    if (c[3] >= 10 || c[4] > 0.93) continue;
    const [x, y] = C.at(c[0], c[1], c[2]);
    const g = Math.max(0, 1 - hyp(c[0] / 70, (c[2] + 36) / 60));
    const hot = c[4] < 0.12;
    put(x, y, dv(hot ? 6 : c[4] < 0.42 ? 4 + (g * power > 0.5) : 3));
    if (wide === 1 || zm > 0.9) put(x, y + 1, dv(c[4] < 0.42 ? 3 : 2));
  }
  ring(0, 9, 2, 0);
  ring(0, 9, 5);
  {
    const [x, z] = ringPt(closed, 3, Math.PI * 1.72);
    const [X, Y] = C.at(x, 12, z);
    const a = Math.round(X);
    const b = Math.round(Y);
    if (dim > 0.8) {
      R(a - 1, b, 3, 2, 5);
      put(a, b - 1, 7);
    }
  }

  /* towers */
  for (const [i, { x, y, Y }] of T.entries()) {
    R(x - 2, y - 1, 5, 2, 3);
    R(x, Y, 1, y - Y, 4);
    R(x - 3, Y - 4, 7, 4, 2);
    for (let k = 0; k < 3; k++) R(x - 2 + k * 2, Y - 3, 1, 2, towers[i] > 0.5 && power > 0.5 ? 8 : k === 1 ? 6 : 4);
  }

  /* platform */
  const quad = (o, u, w, f) => {
    const n = Math.ceil(hyp(...u) * 1.6 * Math.max(1, zm)) + 1;
    const m = Math.ceil(hyp(...w) * 1.6 * Math.max(1, zm)) + 1;
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        const a = i / n;
        const b = j / m;
        const [X, Y] = C.at(o[0] + u[0] * a + w[0] * b, o[1] + u[1] * a + w[1] * b, o[2] + u[2] * a + w[2] * b);
        put(X, Y, typeof f === "function" ? f(a, b, Math.floor(X), Math.floor(Y)) : f);
      }
    }
  };
  const dith = (v, x, y) => {
    const lo = Math.floor(v);
    return v - lo > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo;
  };
  const line = (a, b, v) => quad(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [0, 0, 0], v);
  quad([-PX, PLAT, -PZ], [PX * 2, 0, 0], [0, 0, PZ * 2], (a, b, x, y) =>
    dith(
      (3.3 + (closed ? 2.9 : 2.7) * power * (0.3 + 0.7 * lamp) * Math.max(0, 1 - hyp((a - 0.5) * 1.7, (b - 0.55) * 1.5))) *
        (dim < 0.8 ? 0.8 : 1),
      x,
      y
    )
  );
  for (const side of [-1, 1]) if (side * C.sw < 0) quad([side * PX, 0, -PZ], [0, 0, PZ * 2], [0, PLAT, 0], 3);
  quad([-PX, 0, PZ], [PX * 2, 0, 0], [0, PLAT, 0], 3);
  line([-PX, PLAT, PZ], [PX, PLAT, PZ], 5);
  line([-PX, PLAT, -PZ], [PX, PLAT, -PZ], 5);
  for (const side of [-1, 1]) line([side * PX, PLAT, -PZ], [side * PX, PLAT, PZ], 5);

  if (!board) return null;

  /* the scoreboard hangs square to you and keeps its size, so it can always be read */
  const bw = boardWidth(board);
  const bh = 17;
  const x = Math.round(W / 2 - bw / 2);
  const { y } = board;
  const up = Math.round(5 * sp);
  const rect = [x, y - 7 - up, x + bw, y + bh];
  for (const c of [x + 4, x + bw - 5]) R(c, 0, 1, y, 3);
  for (let k = 1; k <= up; k++) R(x + Math.ceil(k / 2), y - k, bw - 2 * Math.ceil(k / 2), 1, k === up ? 4 : 3);
  R(x, y, bw, bh, 4);
  R(x + 1, y + 1, bw - 2, bh - 2, 0);
  // `bare`: its crown is somewhere else (someone picked it up). `lit`: a workout was just saved, all of it shines
  if (!board.bare) {
    CROWN.forEach((row, b) =>
      [...row].forEach((c, a) => c === "#" && put(Math.round(W / 2) - 4 + a, y - 7 - up + b, b < 1 || board.lit ? 8 : 7))
    );
  }
  const text = (str, tx, ty, v, z = 1) => {
    for (const ch of str) {
      const q = FONT[ch];
      if (q) for (let i = 0; i < 15; i++) if (q[i] === "1") R(tx + (i % 3) * z, ty + ((i / 3) | 0) * z, z, z, v);
      tx += 4 * z;
    }
  };
  const mid = (str, ty, v) => text(str, Math.round(x + bw / 2 - (str.length * 4 - 1) / 2), ty, v);
  if (board.hide) return rect;
  if (board.rest) {
    const n = (board.rest.length * 4 - 1) * 2;
    const a = Math.round(x + bw / 2 - (19 + n) / 2);
    text("REST", a, y + 5, 6);
    text(board.rest, a + 19, y + 2, 8, 2);
    R(x + 2, y + 13, bw - 4, 2, 3);
    R(x + 2, y + 13, Math.round((bw - 4) * board.bar), 2, 7);
  } else {
    mid(String(board.l1 ?? "").toUpperCase(), y + 3, 6);
    mid(String(board.l2 ?? "").toUpperCase(), y + 10, 8);
  }
  if (board.days) board.days.forEach((on, i) => R(Math.round(W / 2) - 13 + i * 4, y + bh + 2, 2, 2, on ? 8 : 3));
  return rect;
}

/**
 * The roof over a tall picture: purlins, the truss, and the two spots its beams
 * come from. A picture no taller than the preview's never reaches it.
 */
export function drawRoof(pix, s, from = 0) {
  const C = seatCam(s);
  const cans = [-38, 38].map((x) => C.at(x, 114, 0).map(Math.round));
  const y = cans[0][1] - 13; // the truss's lower rail
  const row = (j, v, step = 1) => {
    if (j >= from && j < pix.h) for (let i = 0; i < pix.w; i += step) pix.data[j * pix.w + i] = v;
  };
  if (y + 14 < from) return;
  for (let j = from; j < Math.min(pix.h, y - 6); j++) pix.data.fill(1, j * pix.w, (j + 1) * pix.w);
  for (let j = y - 13, gap = 7; j >= from; j -= gap, gap = Math.max(3, gap - 1)) row(j, 2);
  for (let j = from; j < Math.min(pix.h, y - 6); j++) for (let i = (pix.w >> 1) % 25; i < pix.w; i += 25) pix.data[j * pix.w + i] = 2;
  for (let j = y - 5; j < y; j++) row(j, 1);
  row(y - 6, 4);
  row(y, 4);
  for (let i = 0; i < pix.w; i++) {
    const t = i % 10;
    const j = y - 5 + (t < 5 ? t : 9 - t);
    if (j >= from && j < pix.h) pix.data[j * pix.w + i] = 3;
  }
  const box = (x, j0, w, h, v) => {
    for (let j = Math.max(from, j0); j < Math.min(pix.h, j0 + h); j++) for (let i = Math.max(0, x); i < Math.min(pix.w, x + w); i++) pix.data[j * pix.w + i] = v;
  };
  for (const [x, j] of cans) {
    box(x, y + 1, 1, j - 5 - y, 3);
    box(x - 2, j - 4, 5, 4, 4);
    box(x - 1, j, 3, 1, 8);
  }
}

/** Blow the room up onto a picture `GS` times finer. */
export function upscale(dst, src) {
  for (let j = 0; j < dst.h; j++) {
    const row = ((j / GS) | 0) * src.w;
    for (let i = 0; i < dst.w; i++) dst.data[j * dst.w + i] = src.data[row + ((i / GS) | 0)];
  }
}

/** Lay the room's board (the rectangle `drawRoom` returned) back over whatever was drawn on top of it. */
export function boardOver(dst, src, rect) {
  if (!rect) return;
  const x1 = Math.min(dst.w, rect[2] * GS);
  const y1 = Math.min(dst.h, rect[3] * GS);
  for (let j = Math.max(0, rect[1]) * GS; j < y1; j++) {
    for (let i = Math.max(0, rect[0]) * GS; i < x1; i++) {
      dst.data[j * dst.w + i] = src.data[((j / GS) | 0) * src.w + ((i / GS) | 0)];
    }
  }
}
