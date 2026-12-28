/* The gear on the platform: real shapes in inches, ray traced, lit and cut
 * down to the room's nine steps. Ported from the UI refresh preview. Gear is
 * rendered into its own fine layer (steps plus a mask) so a still picture is
 * traced once. Pure: no DOM, the same input always gives the same picture. */

import { BAY, makePix } from "./pix.js";
import { GS, HD, PLAT, PX, PZ } from "./room.js";

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------- shapes ---------- */
const cyl = (a, b, r, m, extra = {}) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return { cy: 1, a, d, q: d[0] ** 2 + d[1] ** 2 + d[2] ** 2, r, m, ...extra };
};
const box = (x0, y0, z0, x1, y1, z1, m) => ({ lo: [x0, y0, z0], hi: [x1, y1, z1], m });
const post = (x, z, h, m = "paint") => box(x - 1.3, 0, z - 1.3, x + 1.3, h, z + 1.3, m);
const shift = (ps, x, y, z) =>
  ps.map((p) =>
    p.lo
      ? { ...p, lo: [p.lo[0] + x, p.lo[1] + y, p.lo[2] + z], hi: [p.hi[0] + x, p.hi[1] + y, p.hi[2] + z] }
      : { ...p, a: [p.a[0] + x, p.a[1] + y, p.a[2] + z] }
  );

/* ---------- motion ---------- */
/* Every kind takes `t` 0..1, its landing, and `a` 0..1, one rep of the lift
   when it is tapped. At t = 1 and a = 0 (or 1) it stands still. */

/* A fall from 1 to 0 that bounces twice. */
function drop(t) {
  if (t <= 0) return 1;
  if (t >= 1) return 0;
  if (t < 0.5) return 1 - (t / 0.5) ** 2;
  if (t < 0.8) return 0.2 * (1 - ((t - 0.65) / 0.15) ** 2);
  return 0.05 * (1 - ((t - 0.9) / 0.1) ** 2);
}
const ease = (v) => v * v * (3 - 2 * v);
/* The value at `a` along [[time, value], ...], eased from stop to stop. */
function along(a, stops) {
  for (let i = 1; i < stops.length; i++) {
    const [t1, v1] = stops[i];
    if (a > t1) continue;
    const [t0, v0] = stops[i - 1];
    return v0 + (v1 - v0) * ease((a - t0) / (t1 - t0));
  }
  return stops[stops.length - 1][1];
}
/* A swing that dies away: starts and ends at rest. */
const sway = (v, turns) => Math.sin(v * Math.PI * 2 * turns) * (1 - v) ** 1.6 * Math.min(1, v * 8);
/* Cylinders turned about the upright line through (cx, cz). */
const spin = (ps, turn, cx, cz) => {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return ps.map((p) => ({
    ...p,
    a: [cx + (p.a[0] - cx) * c - (p.a[2] - cz) * s, p.a[1], cz + (p.a[0] - cx) * s + (p.a[2] - cz) * c],
    d: [p.d[0] * c - p.d[2] * s, p.d[1], p.d[0] * s + p.d[2] * c],
  }));
};
/* One rep off a rack: out of the hooks, `down` and back up, home again. Returns [up, forward]. */
const racked = (a, out, down) => [
  along(a, [[0, 0], [0.12, 2.2], [0.26, 2.2], [0.5, 2.2 - down], [0.58, 2.2 - down], [0.78, 2.2], [0.9, 2.2], [1, 0]]),
  along(a, [[0, 0], [0.1, 0], [0.26, out], [0.78, out], [0.9, 0], [1, 0]]),
];

/* ---------- plates ---------- */
/* Every plate is drawn at one of these sizes, named by its weight in pounds. */
const LB_PLATES = [45, 35, 25, 10, 5, 2.5, 1.25];
const PR = { 45: 8.9, 35: 7.5, 25: 6.1, 10: 4.7, 5: 3.8, 2.5: 3.1, 1.25: 2.5 };
/* Thicker than life, so they can be counted from the stands. */
const PT = { 45: 3.1, 35: 2.8, 25: 2.5, 10: 2.1, 5: 1.8, 2.5: 1.5, 1.25: 1.3 };
const GROOVE = 0.45; // the dark line at a plate's edge
const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const LB_PER_KG = 2.20462;
const MAX_PLATES = 12;

const inPounds = (weight, unit) => (unit === "kg" ? weight * LB_PER_KG : weight);
const sizeOf = (kg) =>
  LB_PLATES.reduce((best, lb) => (Math.abs(lb - kg * LB_PER_KG) < Math.abs(best - kg * LB_PER_KG) ? lb : best));

/* The plate sizes on one side of a `bar` holding `total`; below the bar there are none. */
function plateSizes(total, unit, bar) {
  const set = unit === "kg" ? KG_PLATES : LB_PLATES;
  let side = (total - bar) / 2;
  const out = [];
  for (const p of set) {
    while (side >= p - 0.01 && out.length < MAX_PLATES) {
      out.push(unit === "kg" ? sizeOf(p) : p);
      side -= p;
    }
  }
  return out;
}

/* One side's plates, slid on along x from `x`; `s` is the side, -1 or 1. */
function sidePlates(ps, s, x, y, z, t) {
  const o = [];
  ps.forEach((p, i) => {
    const k = clamp01(t * (1 + ps.length * 0.35) - i * 0.35);
    const off = (1 - k) ** 2 * 26;
    if (k > 0) o.push(cyl([s * (x + off), y, z], [s * (x + off + PT[p]), y, z], PR[p], "iron", { plate: String(p) }));
    x += PT[p] + 0.18;
  });
  return o;
}
const widthOf = (ps) => ps.reduce((x, p) => x + PT[p] + 0.18, 0);

/* A loaded bar; `t` 0..1 slides the plates on one after another. */
function barbell(weight, unit, y, z, t) {
  const o = [cyl([-25.6, y, z], [25.6, y, z], 0.62, "steel", { knurl: 1 })];
  const ps = plateSizes(weight, unit, unit === "kg" ? 20 : 45);
  const x = 27 + widthOf(ps);
  const end = Math.max(43, x + 3); // a very heavy bar gets longer sleeves
  for (const s of [-1, 1]) {
    o.push(cyl([s * 25.4, y, z], [s * 26.8, y, z], 1.7, "steel"), cyl([s * 26.6, y, z], [s * end, y, z], 1.02, "steel"));
    o.push(...sidePlates(ps, s, 27, y, z, t));
    if (ps.length && t >= 1) o.push(cyl([s * x, y, z], [s * (x + 1.3), y, z], 1.9, "paint"));
  }
  return o;
}

/* A machine's two plate pegs, out from `x`, sharing the whole weight: a sled has no bar to count. */
function pegs(weight, unit, x, y, z, t) {
  const ps = plateSizes(weight, unit, 0);
  const end = x + Math.max(10, widthOf(ps) + 2);
  return [-1, 1].flatMap((s) => [cyl([s * (x - 3), y, z], [s * end, y, z], 1.02, "steel"), ...sidePlates(ps, s, x, y, z, t)]);
}

/* A weight stack of 12 slabs of 20 lb. The pinned ones are bright and hang
   `up` off the rest; what is left over sits on top as small add-ons (10, 5,
   2.5), so every step shows, and what is past the whole stack hangs on the pin
   as plates. `at` is a slab's or an add-on's share of the weight, for `gained`. */
const SLABS = 12;
const SLAB = 3.75;
function stack(z, weight, unit, top = 84, y0 = 5, up = 0) {
  const lb = inPounds(weight, unit);
  const on = Math.max(1, Math.min(SLABS, Math.floor(lb / 20 + 0.01)));
  const o = [cyl([-3.2, 0, z], [-3.2, top, z], 0.5, "steel"), cyl([3.2, 0, z], [3.2, top, z], 0.5, "steel")];
  for (let i = 0; i < SLABS; i++) {
    const pinned = SLABS - i <= on;
    const y = y0 + i * SLAB + (pinned ? up + 1.6 : 0);
    o.push({ ...box(-6.5, y, z - 3, 6.5, y + SLAB - 0.9, z + 3, pinned ? "paint" : "dark"), at: pinned ? (SLABS - i) * 20 : null });
  }
  let left = on < SLABS ? lb - on * 20 : 0;
  let y = y0 + SLABS * SLAB + up + 1.6;
  for (const [size, half] of [[10, 4.6], [5, 3.4], [2.5, 2.3]]) {
    if (left < size - 0.6) continue;
    o.push({ ...box(-half, y, z - half * 0.55, half, y + 1.5, z + half * 0.55, "paint"), at: lb - left + size });
    left -= size;
    y += 1.9;
  }
  const pin = y0 + (SLABS - on) * SLAB + 2.4 + up;
  let out = z + 6;
  for (const p of plateSizes(Math.max(0, lb - SLABS * 20) * 2, "lb", 0)) {
    o.push(cyl([0, pin, out - 2.6], [0, pin, out - 2.6 + PT[p]], PR[p], "iron", { plate: String(p) }));
    out += PT[p] + 0.18;
  }
  o.push(cyl([0, pin, z + 3], [0, pin, out], 0.8, "steel"));
  return o;
}

/* What you added to a stack since `from` stands a shade brighter. It comes up
   as the stack settles, one slab after another, and says nothing when there is
   nothing new. */
function gained(shapes, from, weight, unit, t) {
  const [was, now] = [inPounds(from, unit), inPounds(weight, unit)];
  if (!(was > 0) || now - was < 1) return shapes;
  const fresh = shapes.filter((q) => q.at != null && q.at > was + 0.6);
  return shapes.map((q) => {
    const n = fresh.indexOf(q);
    return n < 0 ? q : { ...q, glow: clamp01((t - 0.62 - n * 0.05) * 6) };
  });
}

/* A padded board from `a` to `b` ([y, z] of its middle), made of rolls side by side so it can lean. */
function pad(a, b, half, m = "vinyl") {
  const n = Math.max(2, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 1.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = a[0] + ((b[0] - a[0]) * i) / n;
    const z = a[1] + ((b[1] - a[1]) * i) / n;
    return cyl([-half, y, z], [half, y, z], 1.5, m);
  });
}

/* The bench station, centred on the platform: the pad runs through between the
   uprights, head end behind them, the bar racked over the lifter's eyes.
   `lean` is the back pad's angle in degrees. */
function benchPress(w, unit, t, lean, a0 = 0) {
  const a = (lean * Math.PI) / 180;
  const up = 40 + Math.max(0, lean) * 0.42;
  const o = [
    post(-19, -12, up), post(19, -12, up), box(-19, 3, -13.2, 19, 5.5, -10.8, "paint"),
    box(-20.3, 0, -21, -17.7, 2, 3, "paint"), box(17.7, 0, -21, 20.3, 2, 3, "paint"),
    box(-20.3, up - 2, -11, -17.7, up - 0.5, -6.5, "steel"), box(17.7, up - 2, -11, 20.3, up - 0.5, -6.5, "steel"),
    box(-1.5, 0, 20, 1.5, 14, 23, "paint"), box(-9, 0, 20, 9, 2, 23, "paint"), box(-1.5, 3, -12, 1.5, 5.5, 21, "paint"),
  ];
  if (!lean) o.push(box(-5.5, 15.5, -22, 5.5, 18.5, 26, "vinyl"), box(-1.5, 13.5, -20, 1.5, 15.5, 24, "paint"), box(-1.5, 5, -13, 1.5, 13.5, -11, "paint"));
  else {
    const hinge = 9;
    const L = 30;
    const top = [17 + Math.sin(a) * L, hinge - Math.cos(a) * L];
    o.push(...pad([17, hinge], top, 5.5), box(-5.5, 15.5, hinge + 1.5, 5.5, 18.5, 24, "vinyl"), box(-1.5, 13.5, hinge, 1.5, 15.5, 23, "paint"));
    const mid = [17 + Math.sin(a) * L * 0.6 - 1, hinge - Math.cos(a) * L * 0.6];
    o.push(cyl([0, 4, mid[1]], [0, mid[0], mid[1]], 1.3, "paint"));
    if (lean < 0) o.push(cyl([-7, 24, 25], [7, 24, 25], 2.2, "vinyl"), cyl([0, 14, 25], [0, 24, 25], 1.1, "paint"));
  }
  const [y, z] = racked(a0, 9, lean > 0 ? 15 : 12);
  return [...o, ...barbell(w, unit, up + 0.6 + y, -8.5 + z, t)];
}

/* How far a cable is pulled, 0..1: it lands with one rep and settles; a tap does a deeper one. */
const pulled = (t, a) =>
  along(t, [[0, 0], [0.42, 0.75], [0.55, 0.75], [0.9, 0], [1, 0]]) + along(a, [[0, 0], [0.34, 1], [0.5, 1], [0.86, 0], [1, 0]]);

/* ---------- machines ---------- */
/* The end of an arm of length `len` turned `deg` from straight down toward the front: [y, z]. */
const swing = (y, z, len, deg) => {
  const r = (deg * Math.PI) / 180;
  return [y - Math.cos(r) * len, z + Math.sin(r) * len];
};

/* The frame around a selector machine's stack, behind the lifter. */
const stackFrame = (z, h, w, unit, up) => [
  post(-10, z, h), post(10, z, h), box(-11.3, h - 2, z - 1.3, 11.3, h + 1, z + 1.3, "paint"),
  box(-11.3, 0, z - 2, 11.3, 2.5, z + 2, "paint"), ...stack(z, w, unit, h - 2, 5, up),
];

/* A seated press: chair in front of its stack, two arms ending in handles.
   `arm(side)` is one arm's [from, to], and the handle turns in from there. */
function pressMachine(w, unit, up, seatY, arm) {
  const o = [
    ...stackFrame(-28, 64, w, unit, up),
    box(-1.5, 0, -28, 1.5, 2.5, 22, "paint"), box(-10, 0, 20, 10, 2, 23, "paint"), post(0, 4, seatY),
    box(-7, seatY, -5, 7, seatY + 3, 13, "vinyl"), ...pad([seatY + 6, -8], [seatY + 32, -13], 6),
    box(-1.5, seatY + 8, -27, 1.5, seatY + 11, -11, "paint"),
  ];
  for (const s of [-1, 1]) {
    const [a, b] = arm(s);
    o.push(cyl(a, b, 1.3, "paint"), cyl([b[0] + s, b[1], b[2]], [b[0] - s * 7, b[1], b[2]], 1, "steel", { knurl: 1 }));
  }
  return o;
}

/* A sled on two rails that climb at `deg` from [y, z]. `at(s, off)` is the point
   `s` up the rails and `off` out from them, on the lifter's side. */
function rails(y, z, deg, len, half) {
  const r = (deg * Math.PI) / 180;
  const at = (s, off = 0) => [y + Math.sin(r) * s + Math.cos(r) * off, z - Math.cos(r) * s + Math.sin(r) * off];
  const [ty, tz] = at(len);
  const o = [];
  for (const s of [-half, half]) {
    o.push(cyl([s, y, z], [s, ty, tz], 1.1, "steel"), post(s, tz, ty), box(s - 1.3, 0, tz, s + 1.3, 2.5, z + 1, "paint"), post(s, z, y));
  }
  o.push(box(-half, ty - 2, tz - 1.3, half, ty + 0.6, tz + 1.3, "paint"));
  return { at, o };
}
/* A sled's rep: unhooked, down to the lifter and back up. */
const sled = (a, down) => along(a, [[0, 0], [0.12, 2], [0.46, 2 - down], [0.54, 2 - down], [0.86, 2], [1, 0]]);

/* ---------- gear ---------- */
const GEAR = {
  bench: (w, unit, t, a) => benchPress(w, unit, t, 0, a),
  incline: (w, unit, t, a) => benchPress(w, unit, t, 32, a),
  decline: (w, unit, t, a) => benchPress(w, unit, t, -14, a),
  rack: (w, unit, t, a) => [
    post(-20, -10, 78), post(20, -10, 78), post(-20, 12, 78), post(20, 12, 78),
    box(-21.3, 75.5, -11, 21.3, 78, -8.7, "paint"), box(-21.3, 75.5, 10.8, 21.3, 78, 13.2, "paint"),
    box(-21.3, 75.5, -10, -18.7, 78, 12, "paint"), box(18.7, 75.5, -10, 21.3, 78, 12, "paint"),
    box(-21.3, 0, -10, -18.7, 2.5, 12, "paint"), box(18.7, 0, -10, 21.3, 2.5, 12, "paint"),
    box(-21.3, 50, 13, -18.7, 51.5, 18, "steel"), box(18.7, 50, 13, 21.3, 51.5, 18, "steel"),
    ...barbell(w, unit, 52.6 + racked(a, 7, 21)[0], 15.6 + racked(a, 7, 21)[1], t),
  ],
  // pulled to a stop, held, and let go
  floor: (w, unit, t, a) => barbell(w, unit, 8.9 + (a < 0.58 ? along(a, [[0, 0], [0.36, 19], [0.58, 19]]) : 19 * drop((a - 0.58) / 0.42)), 0, t),
  stand: (w, unit, t, a) => [
    post(-19, -6, 44), post(19, -6, 44), box(-20.3, 0, -18, -17.7, 2, 10, "paint"),
    box(17.7, 0, -18, 20.3, 2, 10, "paint"), box(-19, 4, -7, 19, 6, -5, "paint"),
    box(-20.3, 42, -5, -17.7, 43.5, 0, "steel"), box(17.7, 42, -5, 20.3, 43.5, 0, "steel"),
    ...barbell(w, unit, 44.6 + racked(a, 7, -20)[0], -2.3 + racked(a, 7, -20)[1], t),
  ],
  // they drop in one after the other; a tap curls one, then the other, turning as they come up
  db: (w, unit, t, a) => {
    const o = [];
    const lb = Math.min(150, inPounds(w, unit));
    const R = 2 + lb / 36; // a heavier pair is fatter and longer
    const len = 2.6 + lb / 26;
    const n = String(Math.floor(w));
    [[-1.5, -4.8], [1.5, 5.2]].forEach(([cx, z0], i) => {
      const u = clamp01(t * 1.45 - i * 0.45);
      const c = clamp01(a * 1.5 - i * 0.5);
      const curl = c < 0.6 ? along(c, [[0, 0], [0.42, 1], [0.6, 1]]) : drop((c - 0.6) / 0.4);
      const y = R * 1.06 + drop(u) * 24 + curl * 9;
      const z = z0 + (i ? 1 : -1) * (1 - ease(clamp01(u * 1.15))) * 5; // and roll the last inch into place
      const g = [cyl([cx - 3.2, y, z], [cx + 3.2, y, z], 0.72, "steel", { knurl: 1 })];
      for (const q of [-1, 1]) {
        g.push(
          cyl([cx + q * 3, y, z], [cx + q * 3.7, y, z], R * 0.62, "steel"),
          cyl([cx + q * 3.7, y, z], [cx + q * (3.7 + len), y, z], R * 1.05, "iron", { plate: n }),
          cyl([cx + q * (3.7 + len), y, z], [cx + q * (4.05 + len), y, z], R * 0.4, "steel")
        );
      }
      const turn = (1 - ease(clamp01(u * 1.2))) * (i ? 0.7 : -0.7) + ease(clamp01(c / 0.9)) * Math.PI;
      if (u > 0) o.push(...spin(g, c >= 1 ? 0 : turn, cx, z));
    });
    return o;
  },
  /* the added weight hangs as one stack of plates on the belt */
  belt: (w, unit, t, a) => {
    const o = [
      post(-26, 0, 92), post(26, 0, 92), box(-27.3, 0, -14, -24.7, 2.5, 14, "paint"),
      box(24.7, 0, -14, 27.3, 2.5, 14, "paint"), cyl([-26, 90, 0], [26, 90, 0], 0.9, "steel", { knurl: 1 }),
      box(-27.3, 88, -1.5, -24.7, 93, 1.5, "paint"), box(24.7, 88, -1.5, 27.3, 93, 1.5, "paint"),
    ];
    /* The belt hangs from the bar like a pendulum: it lands swinging, and a tap
       pulls it up for a rep and lets it swing again. */
    const land = clamp01((t - 0.3) / 0.7);
    const rep = along(a, [[0, 0], [0.3, 1], [0.4, 1], [0.62, 0], [1, 0]]);
    const lean = 0.3 * sway(land, 1.5) + 0.26 * sway(clamp01((a - 0.45) / 0.55), 1.5);
    const len = 44 - rep * 17;
    const hook = [Math.sin(lean) * len, 90 - Math.cos(lean) * len];
    const mid = [Math.sin(lean) * (len + 6), 90 - Math.cos(lean) * (len + 6)];
    for (const q of [-7, 7]) o.push(cyl([q, 90, 0], [hook[0], hook[1], 0], 0.55, "steel", { chain: 1 }));
    let z = -2;
    const ps = plateSizes(w * 2, unit, 0);
    ps.forEach((p, i) => {
      // each plate slides on from the front and shoves the belt
      const k = clamp01(t * (1.6 + ps.length * 0.3) - i * 0.3);
      const off = (1 - k) ** 2 * 26;
      if (k > 0) o.push(cyl([mid[0], mid[1], z + off], [mid[0], mid[1], z + off + PT[p]], PR[p] * 1.7, "iron", { plate: String(p) }));
      z += PT[p] + 0.15;
    });
    o.push(cyl([mid[0], mid[1], -4], [mid[0], mid[1], z + 2], 1, "steel"));
    return o;
  },
  pulldown: (w, unit, t, a) => {
    const pull = pulled(t, a) * 26;
    const y = 70 - pull;
    return [
    post(-10, -26, 86), post(10, -26, 86), box(-11.3, 84, -27, 11.3, 87, -24.5, "paint"),
    box(-1.5, 84, -27, 1.5, 87, 24, "paint"), box(-1.5, 0, -27, 1.5, 2.5, 30, "paint"),
    box(-11.3, 0, -28, 11.3, 2.5, -24, "paint"), ...stack(-26, w, unit, 84, 5, pull),
    cyl([0, 51 + pull, -26], [0, 84, -26], 0.35, "steel"), cyl([-0.9, 82, -22], [0.9, 82, -22], 3, "steel"),
    cyl([-0.9, 82, 21], [0.9, 82, 21], 3, "steel"), cyl([0, 82, 24], [0, y, 24], 0.4, "steel"),
    cyl([-17, y, 24], [17, y, 24], 0.85, "steel", { knurl: 1 }), cyl([-17, y, 24], [-24, y - 5, 24], 0.85, "steel"),
    cyl([17, y, 24], [24, y - 5, 24], 0.85, "steel"), post(0, 14, 28), box(-7, 17, 14, 7, 20, 30, "vinyl"),
    box(-1.5, 2, 20, 1.5, 17, 23, "paint"), cyl([-9, 27, 13], [9, 27, 13], 2.4, "vinyl"),
    ];
  },
  row: (w, unit, t, a) => {
    const pull = pulled(t, a) * 26;
    const z = 2 + pull;
    return [
    post(-10, -36, 66), post(10, -36, 66), box(-11.3, 64, -37.3, 11.3, 67, -34.7, "paint"),
    box(-11.3, 0, -38, 11.3, 2.5, -34, "paint"), ...stack(-36, w, unit, 64, 5, pull * 0.45),
    box(-1.5, 5, -36, 1.5, 8, 44, "paint"), cyl([-0.9, 17, -28], [0.9, 17, -28], 3, "steel"),
    cyl([0, 17, -26], [0, 17, z], 0.4, "steel"), cyl([-5, 17, z + 2], [5, 17, z + 2], 0.85, "steel", { knurl: 1 }),
    cyl([-5, 14, z + 2], [-5, 20, z + 2], 0.85, "steel"), cyl([5, 14, z + 2], [5, 20, z + 2], 0.85, "steel"),
    box(-10, 6, -20, -3, 17, -18.5, "steel"), box(3, 6, -20, 10, 17, -18.5, "steel"),
    box(-6.5, 13, 8, 6.5, 16, 44, "vinyl"), box(-1.5, 0, 38, 1.5, 13, 41, "paint"), box(-9, 0, 38, 9, 2, 41, "paint"),
    ];
  },
  /* the bar rides two upright rails */
  smith: (w, unit, t, a) => {
    const y = 47 + along(a, [[0, 0], [0.12, 2], [0.45, -22], [0.55, -22], [0.86, 2], [1, 0]]);
    const o = [box(-23, 81, -9, 23, 84, -6, "paint"), box(-23, 3, -9, 23, 5.5, -6, "paint")];
    for (const s of [-21.5, 21.5]) {
      o.push(
        post(s, -7.5, 84), box(s - 1.3, 0, -20, s + 1.3, 2.5, 22, "paint"), box(s - 1.3, 81.5, -8, s + 1.3, 84, 4, "paint"),
        cyl([s, 2, 2], [s, 82, 2], 0.9, "steel"), box(s - 1.9, y - 3.5, 0, s + 1.9, y + 3.5, 4, "steel")
      );
    }
    return [...o, ...barbell(w, unit, y, 2, t)];
  },
  legpress: (w, unit, t, a) => {
    const { at, o } = rails(9, 16, 45, 66, 12);
    const s = 38 + sled(a, 16);
    const plate = at(s, 8);
    return [
      ...o, ...pad(at(s, 2), at(s, 25), 11, "paint"),
      cyl([-13, ...at(s + 3, 2)], [13, ...at(s + 3, 2)], 1.5, "paint"), ...pegs(w, unit, 15, ...at(s + 7, 3), t),
      cyl([0, ...at(s + 7, 3)], [0, ...plate], 1.3, "paint"),
      box(-13.3, 0, 16, -10.7, 2.5, 50, "paint"), box(10.7, 0, 16, 13.3, 2.5, 50, "paint"), box(-13.3, 0, 48, 13.3, 2.5, 51, "paint"),
      box(-8, 9, 20, 8, 12, 33, "vinyl"), ...pad([14, 34], [38, 48], 8), post(0, 46, 32), post(0, 26, 9),
      cyl([-11, 14, 27], [-11, 20, 27], 0.9, "steel"), cyl([11, 14, 27], [11, 20, 27], 0.9, "steel"),
    ];
  },
  hack: (w, unit, t, a) => {
    const { at, o } = rails(6, 14, 62, 80, 11);
    const s = 30 + sled(a, 16);
    const g = [
      ...o, ...pad(at(s, 3), at(s + 27, 3), 7), ...pegs(w, unit, 14, ...at(s + 14, 1), t),
      cyl([-12, ...at(s + 14, 1)], [12, ...at(s + 14, 1)], 1.3, "paint"), cyl([-12, ...at(s + 28, 1)], [12, ...at(s + 28, 1)], 1.3, "paint"),
      ...pad([3, 18], [11, 40], 13, "paint"), box(-13, 0, 38, 13, 9, 40, "paint"),
    ];
    for (const q of [-1, 1]) {
      g.push(
        cyl([q * 3.5, ...at(s + 28, 8)], [q * 10, ...at(s + 28, 8)], 2.6, "vinyl"), cyl([q * 7, ...at(s + 28, 1)], [q * 7, ...at(s + 28, 8)], 1, "paint"),
        cyl([q * 10, ...at(s + 25, 8)], [q * 10, ...at(s + 25, 14)], 0.9, "steel", { knurl: 1 })
      );
    }
    return g;
  },
  legext: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const [y, z] = swing(20, 14, 16, 8 + pull * 78);
    return [
      ...stackFrame(-30, 62, w, unit, pull * 9),
      box(-1.5, 0, -30, 1.5, 2.5, 16, "paint"), box(-10, 0, 14, 10, 2.5, 17, "paint"), post(0, 8, 19),
      box(-8, 19, -10, 8, 22, 13, "vinyl"), ...pad([25, -13], [47, -20], 7), box(-1.5, 26, -29, 1.5, 29, -17, "paint"),
      cyl([-11, 20, 14], [9, 20, 14], 1.7, "steel"), cyl([-10, 20, 14], [-10, y, z], 1.3, "paint"),
      cyl([-11, y, z], [8, y, z], 1, "steel"), cyl([-8, y, z], [8, y, z], 2.8, "vinyl"),
      cyl([-9.5, 19, -5], [-9.5, 27, -5], 0.9, "steel"), cyl([9.5, 19, -5], [9.5, 27, -5], 0.9, "steel"),
    ];
  },
  legcurl: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const [y, z] = swing(23, 19, 17, 84 + pull * 88);
    return [
      ...stackFrame(-32, 62, w, unit, pull * 9),
      box(-1.5, 0, -32, 1.5, 2.5, 18, "paint"), box(-10, 0, 16, 10, 2.5, 19, "paint"), post(0, -14, 24), post(0, 12, 22),
      ...pad([28, -21], [24, 0], 7), ...pad([24, 1], [22, 16], 7),
      cyl([-11, 23, 19], [9, 23, 19], 1.7, "steel"), cyl([-10, 23, 19], [-10, y, z], 1.3, "paint"),
      cyl([-11, y, z], [8, y, z], 1, "steel"), cyl([-8, y + 0.5, z], [8, y + 0.5, z], 2.8, "vinyl"),
      cyl([-10, 17, -18], [10, 17, -18], 0.9, "steel", { knurl: 1 }),
    ];
  },
  chest: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const [y, z] = swing(63, -14, 28, 38 + pull * 30);
    return [
      ...pressMachine(w, unit, pull * 10, 16, (s) => [[s * 16, 63, -14], [s * 16, y, z]]),
      cyl([-17, 63, -14], [17, 63, -14], 1.5, "paint"), box(-1.5, 61.5, -28, 1.5, 64.5, -14, "paint"),
    ];
  },
  shoulder: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const [y, z] = swing(38, -26, 32, 100 + pull * 38);
    return [
      ...pressMachine(w, unit, pull * 10, 16, (s) => [[s * 16, 38, -26], [s * 16, y, z]]),
      cyl([-17, 38, -26], [17, 38, -26], 1.5, "paint"),
    ];
  },
  calf: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const y = 57 + pull * 6;
    const o = [
      ...stackFrame(-20, 74, w, unit, pull * 9),
      box(-1.5, 0, -20, 1.5, 2.5, 14, "paint"), box(-13, 0, 6, 13, 6, 17, "vinyl"), cyl([-12, 59, -16], [12, 59, -16], 1.5, "steel"),
      cyl([-10, 49, -14], [10, 49, -14], 0.9, "steel", { knurl: 1 }),
    ];
    for (const s of [-1, 1]) {
      o.push(cyl([s * 7.5, 59, -16], [s * 7.5, y, 13], 1.4, "paint"), cyl([s * 7.5, y - 1, 4], [s * 7.5, y - 1, 15], 2.9, "vinyl"));
    }
    return o;
  },
  /* two towers and a handle from each; they meet in front */
  cable: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const y = 52 - pull * 10;
    const z = 6 + pull * 18;
    const o = [box(-25, 84, -7.3, 25, 87, -4.7, "paint")];
    for (const s of [-1, 1]) {
      const x = s * (11 - pull * 7);
      o.push(
        ...shift(stackFrame(-6, 86, w, unit, pull * 20), s * 27, 0, 0), box(s * 27 - 1.3, 0, -20, s * 27 + 1.3, 2.5, 16, "paint"),
        cyl([s * 15, 2, -2], [s * 15, 84, -2], 1, "steel"), box(s * 15 - 2.4, 50, -4.4, s * 15 + 2.4, 58, 0.4, "paint"),
        cyl([s * 15 - 0.9, 54, 3], [s * 15 + 0.9, 54, 3], 2.8, "steel"), cyl([s * 15, 54, 4], [x, y, z], 0.45, "steel"),
        cyl([x, y - 3.4, z + 1], [x, y + 3.4, z + 1], 1.5, "vinyl")
      );
    }
    return o;
  },
  /* one tower, the pulley by the floor and a straight bar on it */
  lowcable: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const y = 17 + pull * 26;
    const z = 8 + pull * 4;
    return [
      ...stackFrame(-22, 86, w, unit, pull * 24), cyl([0, 2, -15], [0, 85, -15], 1.1, "steel"),
      box(-1.5, 84, -22, 1.5, 87, -14, "paint"), box(-13, 0, -20, 13, 2, 20, "vinyl"),
      box(-2.6, 4, -17.5, 2.6, 12, -12.5, "paint"), cyl([-0.9, 8, -9.5], [0.9, 8, -9.5], 3.2, "steel"),
      cyl([0, 9, -7], [0, y, z], 0.45, "steel"), cyl([-14, y, z], [14, y, z], 1.1, "steel", { knurl: 1 }),
      cyl([-1.8, y, z], [1.8, y, z], 2, "paint"),
    ];
  },
  /* lifts with no gear of their own: one upright peg on a base, the weight stacked on it */
  peg: (w, unit, t, a) => {
    const o = [
      box(-10, 0, -10, 10, 1.6, 10, "vinyl"), cyl([0, 1.6, 0], [0, 26, 0], 1.02, "steel"),
      cyl([0, 1.6, 0], [0, 2.4, 0], 2.4, "steel"),
    ];
    const ps = plateSizes(w * 2, unit, 0);
    let y = 2.4;
    ps.forEach((p, i) => {
      const k = clamp01(t * (1.4 + ps.length * 0.35) - i * 0.35);
      // a tap hops the stack, top plate highest, and it clacks back down
      const c = clamp01(a * 1.25 - (ps.length - 1 - i) * 0.04);
      const hop = (i + 1) * 2.6 * (c < 0.35 ? along(c, [[0, 0], [0.35, 1]]) : drop((c - 0.35) / 0.65));
      const off = drop(k) * 20 + hop;
      if (k > 0) o.push(cyl([0, y + off, 0], [0, y + off + PT[p], 0], PR[p], "iron", { plate: String(p) }));
      y += PT[p] + 0.18;
    });
    return o;
  },
};

/* How each kind stands on the platform: scale (inches to room units), turn, and how far it is pushed back. */
const STAND = {
  floor: [0.67, -34], bench: [0.62, -24, 1], incline: [0.6, -24, 1], decline: [0.62, -24, 1],
  rack: [0.5, -28], stand: [0.6, -24], db: [1.15, -40],
  belt: [0.46, -20], pulldown: [0.44, -36], row: [0.52, -50, 3], peg: [1.3, -30], plan: [0.52, 0],
  smith: [0.48, -28], legpress: [0.52, -52, 12], hack: [0.5, -44, 4], legext: [0.58, -48, -6], legcurl: [0.56, -52, -3],
  chest: [0.55, -40, -4], shoulder: [0.55, -40, -6], calf: [0.5, -38, -4], cable: [0.44, -24], lowcable: [0.48, -40, -2],
};

/* Each kind's own close-up camera, for the list icons. */
const ICON_CAMS = {
  bench: { yaw: -34, pitch: 10, d: 190, at: [0, 22, 2], f: 3.45 },
  incline: { yaw: -34, pitch: 10, d: 190, at: [0, 26, 0], f: 3.3 },
  decline: { yaw: -34, pitch: 10, d: 190, at: [0, 22, 0], f: 3.45 },
  rack: { yaw: -30, pitch: 9, d: 260, at: [0, 38, 0], f: 3.7 },
  floor: { yaw: -50, pitch: 10, d: 160, at: [-1, 12, 0], f: 3.3 * 1.25 },
  stand: { yaw: -24, pitch: 8, d: 210, at: [0, 24, 0], f: 3.7 },
  db: { yaw: -42, pitch: 13, d: 70, at: [0, 4, 0], f: 3.6 * 1.05 },
  belt: { yaw: -22, pitch: 5, d: 270, at: [0, 46, 0], f: 3.3 },
  pulldown: { yaw: -38, pitch: 9, d: 270, at: [0, 43, 0], f: 3.4 },
  row: { yaw: -56, pitch: 10, d: 240, at: [0, 30, 0], f: 3.35 },
  peg: { yaw: -30, pitch: 16, d: 110, at: [0, 12, 0], f: 4 },
  smith: { yaw: -28, pitch: 8, d: 270, at: [0, 41, 0], f: 3.5 },
  legpress: { yaw: -56, pitch: 12, d: 240, at: [0, 27, 9], f: 3.6 },
  hack: { yaw: -48, pitch: 10, d: 250, at: [0, 36, 4], f: 3.5 },
  legext: { yaw: -52, pitch: 11, d: 220, at: [0, 30, -6], f: 3.6 },
  legcurl: { yaw: -54, pitch: 12, d: 230, at: [0, 30, -3], f: 3.6 },
  chest: { yaw: -42, pitch: 10, d: 230, at: [0, 32, -6], f: 3.6 },
  shoulder: { yaw: -42, pitch: 10, d: 230, at: [0, 32, -6], f: 3.6 },
  calf: { yaw: -40, pitch: 9, d: 250, at: [0, 37, -4], f: 3.6 },
  cable: { yaw: -26, pitch: 8, d: 280, at: [0, 43, 0], f: 3.4 },
  lowcable: { yaw: -44, pitch: 9, d: 270, at: [0, 43, -4], f: 3.4 },
};

/* ---------- tracer ---------- */
/* The nearest hit so far: distance, normal, shape, whether it is a flat end. */
let ht, hx, hy, hz, hp, hcap;

/* A group is skipped whole when the ray misses the ball around it. */
function scan(ox, oy, oz, dx, dy, dz, ps, any) {
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.g) {
      const x = ox - p.c[0];
      const y = oy - p.c[1];
      const z = oz - p.c[2];
      const b = x * dx + y * dy + z * dz;
      const c = x * x + y * y + z * z - p.r * p.r;
      if (b * b - c < 0 || (c > 0 && b > 0)) continue;
      if (scan(ox, oy, oz, dx, dy, dz, p.g, any)) return true;
    } else if (p.cy) {
      const a = p.a;
      const b = p.d;
      const x = ox - a[0];
      const y = oy - a[1];
      const z = oz - a[2];
      const bd = b[0] * dx + b[1] * dy + b[2] * dz;
      const bo = b[0] * x + b[1] * y + b[2] * z;
      const q = p.q;
      const k2 = q - bd * bd + 1e-9;
      const k1 = q * (x * dx + y * dy + z * dz) - bo * bd;
      const k0 = q * (x * x + y * y + z * z) - bo * bo - p.r * p.r * q;
      let h = k1 * k1 - k2 * k0;
      if (h < 0) continue;
      h = Math.sqrt(h);
      let t = (-k1 - h) / k2;
      const v = bo + t * bd;
      if (v > 0 && v < q) {
        if (t > 0.02 && t < ht) {
          ht = t;
          hp = p;
          hcap = 0;
          hx = (x + t * dx - (b[0] * v) / q) / p.r;
          hy = (y + t * dy - (b[1] * v) / q) / p.r;
          hz = (z + t * dz - (b[2] * v) / q) / p.r;
          if (any) return true;
        }
      } else {
        t = ((v < 0 ? 0 : q) - bo) / bd;
        if (Math.abs(k1 + k2 * t) < h && t > 0.02 && t < ht) {
          const s = (v < 0 ? -1 : 1) / Math.sqrt(q);
          ht = t;
          hp = p;
          hcap = 1;
          hx = b[0] * s;
          hy = b[1] * s;
          hz = b[2] * s;
          if (any) return true;
        }
      }
    } else {
      const l = p.lo;
      const u = p.hi;
      let n = -1e9;
      let f = 1e9;
      let ax = 0;
      let inv = 1 / (dx || 1e-9);
      let a = (l[0] - ox) * inv;
      let b = (u[0] - ox) * inv;
      if (a > b) { const c = a; a = b; b = c; }
      if (a > n) n = a;
      if (b < f) f = b;
      inv = 1 / (dy || 1e-9);
      a = (l[1] - oy) * inv;
      b = (u[1] - oy) * inv;
      if (a > b) { const c = a; a = b; b = c; }
      if (a > n) { n = a; ax = 1; }
      if (b < f) f = b;
      inv = 1 / (dz || 1e-9);
      a = (l[2] - oz) * inv;
      b = (u[2] - oz) * inv;
      if (a > b) { const c = a; a = b; b = c; }
      if (a > n) { n = a; ax = 2; }
      if (b < f) f = b;
      if (n < f && n > 0.02 && n < ht) {
        ht = n;
        hp = p;
        hcap = 0;
        hx = ax === 0 ? -Math.sign(dx) : 0;
        hy = ax === 1 ? -Math.sign(dy) : 0;
        hz = ax === 2 ? -Math.sign(dz) : 0;
        if (any) return true;
      }
    }
  }
  return false;
}
const trace = (ox, oy, oz, dx, dy, dz, ps, any) => {
  ht = 1e9;
  hp = null;
  return scan(ox, oy, oz, dx, dy, dz, ps, any) || hp !== null;
};

/* The loose shapes go inside one ball, so most rays skip them all at once. */
function bundle(ps) {
  const groups = ps.filter((p) => p.g);
  const loose = ps.filter((p) => !p.g);
  if (loose.length < 4) return ps;
  const a = [1e9, 1e9, 1e9];
  const b = [-1e9, -1e9, -1e9];
  for (const p of loose) {
    for (let i = 0; i < 3; i++) {
      a[i] = Math.min(a[i], p.lo ? p.lo[i] : Math.min(p.a[i], p.a[i] + p.d[i]) - p.r);
      b[i] = Math.max(b[i], p.hi ? p.hi[i] : Math.max(p.a[i], p.a[i] + p.d[i]) + p.r);
    }
  }
  return [
    ...groups,
    { g: loose, c: [0, 1, 2].map((i) => (a[i] + b[i]) / 2), r: hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 },
  ];
}

const nrm = (v) => {
  const l = hyp(...v);
  return v.map((x) => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function eye(cam) {
  const yw = (cam.yaw * Math.PI) / 180;
  const pt = (cam.pitch * Math.PI) / 180;
  const o = [
    cam.at[0] + cam.d * Math.sin(yw) * Math.cos(pt),
    cam.at[1] + cam.d * Math.sin(pt),
    cam.at[2] + cam.d * Math.cos(yw) * Math.cos(pt),
  ];
  const F = nrm([0, 1, 2].map((i) => cam.at[i] - o[i]));
  const R = nrm(cross(F, [0, 1, 0]));
  return { o, F, R, U: cross(R, F) };
}

/* Which shapes can a pixel's rays reach? Each shape's box is projected (and,
   for the floor shadow, slid down the key light onto the floor), so rays are
   only cast where something can be and only against what is there. */
const TILE = 8;
function coverage(ps, o, F, R, U, W, H, f, oy, up) {
  const cols = Math.ceil(W / TILE);
  const rows = Math.ceil(H / TILE);
  const tiles = Array.from({ length: cols * rows }, () => []);
  const near = new Uint8Array(W * H);
  const leaves = [];
  const walk = (list) => list.forEach((p) => (p.g ? walk(p.g) : leaves.push(p)));
  walk(ps);
  const rect = (points) => {
    let x0 = 1e9;
    let y0 = 1e9;
    let x1 = -1e9;
    let y1 = -1e9;
    for (const c of points) {
      const d = [c[0] - o[0], c[1] - o[1], c[2] - o[2]];
      const z = dot(d, F);
      if (z <= 0.02) return [0, 0, W, H];
      const x = W / 2 + (dot(d, R) / z) * f * (W / 2);
      const y = oy - (dot(d, U) / z) * f * (W / 2);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    return [Math.max(0, Math.floor(x0) - 2), Math.max(0, Math.floor(y0) - 2), Math.min(W, Math.ceil(x1) + 2), Math.min(H, Math.ceil(y1) + 2)];
  };
  const fill = ([x0, y0, x1, y1]) => {
    for (let j = y0; j < y1; j++) if (x1 > x0) near.fill(1, j * W + x0, j * W + x1);
  };
  for (const p of leaves) {
    const lo = p.lo ? p.lo : [0, 1, 2].map((i) => Math.min(p.a[i], p.a[i] + p.d[i]) - p.r);
    const hi = p.hi ? p.hi : [0, 1, 2].map((i) => Math.max(p.a[i], p.a[i] + p.d[i]) + p.r);
    const corners = [];
    for (let k = 0; k < 8; k++) corners.push([k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]]);
    const seen = rect(corners);
    fill(seen);
    const [x0, y0, x1, y1] = seen;
    if (x1 > x0 && y1 > y0) {
      for (let j = (y0 / TILE) | 0; j <= ((y1 - 1) / TILE) | 0; j++) {
        for (let i = (x0 / TILE) | 0; i <= ((x1 - 1) / TILE) | 0; i++) tiles[j * cols + i].push(p);
      }
    }
    if (up) {
      fill(
        rect(
          corners.map((c) => {
            const t = (Math.max(c[1], 0.05) - 0.05) / up[1];
            return [c[0] - up[0] * t, 0, c[2] - up[2] * t];
          })
        )
      );
    }
  }
  return { near, at: (i, j) => tiles[((j / TILE) | 0) * cols + ((i / TILE) | 0)] };
}

const AA = [[0.28, 0.22], [0.78, 0.3], [0.22, 0.72], [0.72, 0.8]];

/* Trace shapes on a W x H fine picture and keep just the part that was painted. */
function shade(shapes, cam, { W, H, oy = H / 2, pow = 1, fast = false, boards = null }) {
  const f = cam.f;
  const ps = bundle(shapes);
  const { o, F, R, U } = eye(cam);
  const K = nrm([0, 1, 2].map((i) => -R[i] * 0.45 + U[i] * 0.8 - F[i] * 0.55));
  const Hv = nrm([0, 1, 2].map((i) => K[i] - F[i]));
  const UP = nrm([K[0] * 0.35, 1, K[2] * 0.35]);
  const cover = coverage(ps, o, F, R, U, W, H, f, oy, boards ? UP : null);
  let kind = 0;
  let part = null;

  /* the light at a point of pixel (pi, pj): -1 for nothing, 1.7 for floor shadow */
  const one = (i, j, pi, pj) => {
    const u = (i - W / 2) / (W / 2) / f;
    const v = (oy - j) / (W / 2) / f;
    let dx = F[0] + R[0] * u + U[0] * v;
    let dy = F[1] + R[1] * u + U[1] * v;
    let dz = F[2] + R[2] * u + U[2] * v;
    const n = 1 / hyp(dx, dy, dz);
    dx *= n;
    dy *= n;
    dz *= n;
    kind = 0;
    part = null;
    if (!trace(o[0], o[1], o[2], dx, dy, dz, cover.at(pi, pj))) {
      const s = -o[1] / dy;
      if (boards && s > 0) {
        const X = o[0] + dx * s;
        const Z = o[2] + dz * s;
        if (boards(X, Z) && trace(X, 0.05, Z, UP[0], UP[1], UP[2], ps, true)) {
          kind = 1;
          return 1.7;
        }
      }
      return -1;
    }
    const s = ht;
    const q = hp;
    const n0 = hx;
    const n1 = hy;
    const n2 = hz;
    const cap = hcap;
    const X = o[0] + dx * s;
    const Y = o[1] + dy * s;
    const Z = o[2] + dz * s;
    const m = q.m;
    let dif = Math.max(0, n0 * K[0] + n1 * K[1] + n2 * K[2]);
    const sp = Math.max(0, n0 * Hv[0] + n1 * Hv[1] + n2 * Hv[2]) ** (m === "steel" ? 18 : 10);
    if (dif > 0 && trace(X + n0 * 0.06, Y + n1 * 0.06, Z + n2 * 0.06, K[0], K[1], K[2], ps, true)) dif *= 0.3;
    kind = 2;
    part = q;
    if (m === "steel") return 6.1 + dif * 2 + sp * 1.5 - (q.chain && ((Y * 0.5) | 0) & 1 ? 2.5 : 0);
    if (m === "iron") {
      let l = 3 + dif * 2.8 + sp * 1.5;
      if (cap && q.plate) {
        const a = X - q.a[0];
        const b = Y - q.a[1];
        const c = Z - q.a[2];
        const h = a * n0 + b * n1 + c * n2;
        const e = hyp(a - n0 * h, b - n1 * h, c - n2 * h) / q.r;
        if (e > 0.85) l = Math.max(l + 2.6, 7.1);
        else if (e > 0.72) l -= 1.2;
        else if (e < 0.3) l += 1.7;
      } else if (!cap) {
        l += 1;
        if (q.plate) {
          // along the rim, a dark line where one plate ends and the next begins
          const w = Math.sqrt(q.q);
          const along1 = ((X - q.a[0]) * q.d[0] + (Y - q.a[1]) * q.d[1] + (Z - q.a[2]) * q.d[2]) / w;
          if (Math.min(along1, w - along1) < GROOVE) l -= 3.2;
        }
      }
      return l;
    }
    if (m === "dark") return 2 + dif * 1.4;
    return m === "paint" ? 4.5 + dif * 3.7 + sp + (q.glow ?? 0) * 2.6 : 3 + dif * 2.6 + sp;
  };

  const V = new Float32Array(W * H).fill(-1);
  const O = new Uint8Array(W * H);
  const Q = new Array(W * H).fill(null);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const q = j * W + i;
      if (!cover.near[q]) continue;
      V[q] = one(i + 0.5, j + 0.5, i, j);
      O[q] = kind;
      Q[q] = part;
    }
  }
  /* smooth only where one shape meets another or the air */
  if (!fast) {
    for (let j = 1; j < H - 1; j++) {
      for (let i = 1; i < W - 1; i++) {
        const q = j * W + i;
        const a0 = q - 1;
        const a1 = q + 1;
        const a2 = q - W;
        const a3 = q + W;
        if (O[q] === 2) {
          if (O[a0] === 2 && O[a1] === 2 && O[a2] === 2 && O[a3] === 2 && Q[a0] === Q[q] && Q[a1] === Q[q] && Q[a2] === Q[q] && Q[a3] === Q[q]) continue;
        } else if (O[a0] !== 2 && O[a1] !== 2 && O[a2] !== 2 && O[a3] !== 2) continue;
        let n = 0;
        let sum = 0;
        let last = null;
        for (const [a, c] of AA) {
          const e = one(i + a, j + c, i, j);
          if (kind === 2) {
            n++;
            sum += e;
            last = part;
          }
        }
        if (n > 1) {
          V[q] = sum / n;
          O[q] = 2;
          Q[q] = last;
        } else if (!n && O[q] === 2) {
          O[q] = 0;
          V[q] = -1;
        }
      }
    }
  }

  const steps = new Uint8Array(W * H);
  const mask = new Uint8Array(W * H);
  let x0 = W;
  let y0 = H;
  let x1 = 0;
  let y1 = 0;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const q = j * W + i;
      const c = O[q];
      let v;
      if (c === 2) {
        v = Math.max(1, Math.min(8, Math.floor(V[q] * (0.45 + 0.55 * pow) + 0.5 + (BAY[(j & 3) * 4 + (i & 3)] - 0.5) * 0.5)));
      } else if ((i && O[q - 1] === 2) || (i < W - 1 && O[q + 1] === 2) || (j && O[q - W] === 2) || (j < H - 1 && O[q + W] === 2)) {
        v = 0; // the outline
      } else if (c === 1) {
        v = BAY[(((j / GS) | 0) & 3) * 4 + (((i / GS) | 0) & 3)] > 0.45 ? 2 : 1;
      } else continue;
      steps[q] = v;
      mask[q] = 1;
      if (i < x0) x0 = i;
      if (i >= x1) x1 = i + 1;
      if (j < y0) y0 = j;
      if (j >= y1) y1 = j + 1;
    }
  }
  const w = Math.max(0, x1 - x0);
  const h = Math.max(0, y1 - y0);
  const layer = { x: w ? x0 : 0, y: h ? y0 : 0, w, h, steps: new Uint8Array(w * h), mask: new Uint8Array(w * h) };
  for (let j = 0; j < h; j++) {
    const from = (y0 + j) * W + x0;
    layer.steps.set(steps.subarray(from, from + w), j * w);
    layer.mask.set(mask.subarray(from, from + w), j * w);
  }
  return layer;
}

/* ---------- layers ---------- */
const KEEP = 6;
const kept = new Map();
function cached(key, make) {
  let layer = kept.get(key);
  if (layer) kept.delete(key);
  else layer = make();
  kept.set(key, layer);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value);
  return layer;
}

const seatKey = (s) => [s.w, s.h, s.tilt, s.yaw, s.zoom, s.oy];

/* Stand shapes on the platform as seen from a room seat. */
function onPlatform(kind, shapes, s, pow, fast, turn) {
  const [k, y0, back = 0] = STAND[kind];
  const yaw = turn ?? y0;
  const a = (yaw * Math.PI) / 180;
  const cy = Math.cos(a);
  const sy = Math.sin(a);
  return shade(
    back ? shift(shapes, 0, 0, -back) : shapes,
    { yaw: yaw + s.yaw, pitch: s.tilt, d: HD / k, at: [0, -PLAT / k, 0], f: (HD * s.zoom) / (s.w / 2) },
    {
      W: s.w * GS,
      H: s.h * GS,
      oy: s.oy * GS,
      pow,
      fast,
      boards: (X, Z) => Math.abs((X * cy - Z * sy) * k) < PX && Math.abs((X * sy + Z * cy) * k) < PZ,
    }
  );
}

/**
 * One lift's gear for a room seat, as a fine layer `{ x, y, w, h, steps, mask }`.
 * `t` 0..1 is the landing; `fast` skips smoothing while things move; `turn`
 * overrides how the gear stands (the New best card uses BEST_TURN). `act` 0..1
 * is one rep of the lift, for a tap. `from`: the weight you started at; on a
 * stack, what is new since then stands brighter.
 * The layer is cached and shared: do not write to it.
 */
export function gearLayer({ kind, weight, from = null, unit = "lb", t = 1, act = 0, seat: s, power = 1, fast = false, turn = null }) {
  const k = GEAR[kind] ? kind : "peg";
  const key = JSON.stringify([k, weight, from, unit, t, act, seatKey(s), power, fast, turn]);
  return cached(key, () => onPlatform(k, gained(GEAR[k](weight, unit, t, act), from, weight, unit, t), s, power, fast, turn));
}

/** The turn of the bar on the New best card. */
export const BEST_TURN = -42;

const MAX_STACKS = 6;
const FULL = 5; // plates for every planned set
const BAR_Y = 48;

/* One stack of plates per planned lift, a bar across at the plan. */
function planShapes(stacks, t, a = 0) {
  const n = stacks.length;
  const gap = Math.min(25, 100 / n);
  const r = Math.min(10.5, gap * 0.42);
  const up = (n * gap) / 2 + 1;
  const o = stacks.map((s, i) => {
    const x = (i - (n - 1) / 2) * gap;
    const k = Math.round(Math.max(0, Math.min(1.4, s.done)) * FULL);
    const g = [cyl([x, 0, 0], [x, BAR_Y + 7, 0], 0.9, "steel")];
    let top = BAR_Y + 7;
    for (let j = 0; j < k; j++) {
      const f = t >= 1 ? 1 : clamp01(t * 2.2 - j * 0.16 - i * 0.1);
      if (f <= 0) continue;
      // a tap runs a wave along the stacks
      const c = clamp01(a * 1.6 - i * (0.6 / Math.max(1, n - 1)) * (n > 1 ? 1 : 0));
      const hop = (j + 1) * 1.7 * (c < 0.35 ? along(c, [[0, 0], [0.35, 1]]) : drop((c - 0.35) / 0.65));
      const y = (j * BAR_Y) / FULL + drop(f) * 30 + hop;
      const m = s.ok ? "paint" : "iron";
      g.push(
        cyl([x, y, 0], [x, y + BAR_Y / FULL - 2.6, 0], r, m),
        cyl([x, y + BAR_Y / FULL - 2.6, 0], [x, y + BAR_Y / FULL - 0.4, 0], (6 * r) / 10.5, "iron")
      );
      top = Math.max(top, y + BAR_Y / FULL);
    }
    return { g, c: [x, 34, 0], r: Math.max(46, hyp(top - 34, r) + 1) };
  });
  for (const s of [-1, 1]) o.push(box(s * up - 0.9, 0, -1, s * up + 0.9, BAR_Y + 3, 1, "steel"));
  o.push(cyl([-up, BAR_Y, 0], [up, BAR_Y, 0], 0.8, "steel"));
  return o;
}

/**
 * The plan's stacks for a room seat: 1 to 6 of `{ done, ok }`, `done` 0..1.4 of
 * the planned sets (five plates = all of them), `ok` = on plan (bright).
 * Returns a layer like `gearLayer`'s, or null with nothing to stack.
 */
export function planLayer({ stacks, t = 1, act = 0, seat: s, power = 1, fast = false }) {
  const list = (stacks ?? []).slice(0, MAX_STACKS).map(({ done, ok }) => ({ done: Number(done) || 0, ok: Boolean(ok) }));
  if (!list.length) return null;
  const key = JSON.stringify(["plan", list, t, act, seatKey(s), power, fast]);
  return cached(key, () => onPlatform("plan", planShapes(list, t, act), s, power, fast, null));
}

/** Put a layer on a fine picture. */
export function paintLayer(pix, layer) {
  if (!layer) return;
  for (let j = 0; j < layer.h; j++) {
    const y = layer.y + j;
    if (y < 0 || y >= pix.h) continue;
    for (let i = 0; i < layer.w; i++) {
      const x = layer.x + i;
      if (!layer.mask[j * layer.w + i] || x < 0 || x >= pix.w) continue;
      pix.data[y * pix.w + x] = layer.steps[j * layer.w + i];
      if (pix.mask) pix.mask[y * pix.w + x] = 1;
    }
  }
}

export const ICON_W = 90;
export const ICON_H = 69;

/** A small picture of the gear on nothing: a 90 x 69 pix with its mask. */
export function gearIcon(kind, weight, unit = "lb") {
  const k = GEAR[kind] ? kind : "peg";
  const pix = makePix(ICON_W, ICON_H);
  pix.mask = new Uint8Array(ICON_W * ICON_H);
  paintLayer(pix, shade(GEAR[k](weight, unit, 1, 0), ICON_CAMS[k], { W: ICON_W, H: ICON_H }));
  return pix;
}

export { shade, cyl, box, post };
