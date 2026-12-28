/* The parts gear is built from: shapes in inches (x across, y up, z toward the
 * front), the motions, plates, stacks and machine frames. gear.js and gearMore.js
 * put them together. Pure, and imports nothing. */

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* ---------- shapes ---------- */
const cyl = (a, b, r, m, extra = {}) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return { cy: 1, a, d, q: d[0] ** 2 + d[1] ** 2 + d[2] ** 2, r, m, ...extra };
};
const box = (x0, y0, z0, x1, y1, z1, m) => ({ lo: [x0, y0, z0], hi: [x1, y1, z1], m });
/* A ball round `at`: a cylinder of no length to everything but the tracer. */
const ball = (at, r, m) => ({ ball: 1, a: at, d: [0, 0, 0], r, m });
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

/* A padded board from `a` to `b` ([y, z] of its middle), made of rolls side by side so it can lean. */
function pad(a, b, half, m = "vinyl") {
  const n = Math.max(2, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 1.5));
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = a[0] + ((b[0] - a[0]) * i) / n;
    const z = a[1] + ((b[1] - a[1]) * i) / n;
    return cyl([-half, y, z], [half, y, z], 1.5, m);
  });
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

export {
  along, ball, barbell, box, clamp01, cyl, drop, ease, GROOVE, hyp, inPounds, pad, pegs, plateSizes, post, PR, pressMachine, PT,
  pulled, racked, rails, shift, sidePlates, sled, stack, stackFrame, sway, swing, widthOf,
};
