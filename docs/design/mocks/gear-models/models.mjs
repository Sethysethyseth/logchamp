/* Prototype gear, same style as GEAR in the app's room/gear.js: inches, x across, y up, z toward the front.
 * (w, unit, t) like the app's; the tap (a) is not done here. Cameras are for the list picture. */
import { cyl, box, post, along, clamp01, plateSizes, sidePlates, widthOf, barbell, pegs, stackFrame, pad, pressMachine, rails, swing, inPounds, PR, PT } from "./gear.gen.mjs";

/* A ball: bands round many axes, so the light on it is a ball's. */
function ball(x, y, z, r, m, n = 26) {
  return Array.from({ length: n }, (_, i) => {
    const v = (i + 0.5) / n;
    const p = i * 2.39996;
    const s = Math.sqrt(1 - v * v);
    const d = [s * Math.cos(p), v, s * Math.sin(p)].map((q) => q * r * 0.16);
    return cyl([x - d[0], y - d[1], z - d[2]], [x + d[0], y + d[1], z + d[2]], r * 0.987, m);
  });
}
const line = (pts, r, m, extra) => pts.slice(1).map((p, i) => cyl(pts[i], p, r, m, extra));
const ring = (n, at, r, m) => line(Array.from({ length: n + 1 }, (_, i) => at((i / n) * Math.PI * 2)), r, m);
/* Plates along any line from `o` in direction `d`. */
function threaded(ps, o, d) {
  const l = Math.hypot(...d);
  const u = d.map((v) => v / l);
  let s = 0;
  return ps.map((p) => {
    const a = o.map((v, i) => v + u[i] * s);
    s += PT[p] + 0.18;
    return cyl(a, o.map((v, i) => v + u[i] * (s - 0.18)), PR[p], "iron", { plate: String(p) });
  });
}
const flat = (w, unit, x, z, y = 0) => threaded(plateSizes(w * 2, unit, 0), [x, y, z], [0, 1, 0]);
const feet = (x, z0, z1) => [-1, 1].map((s) => box(s * x - 1.3, 0, z0, s * x + 1.3, 2.5, z1, "paint"));
const both = (f) => [-1, 1].flatMap(f);

/* A bent curl bar, its middle at [y, z]. */
function ezBar(w, unit, y, z, t) {
  const ps = plateSizes(w, unit, unit === "kg" ? 10 : 25);
  const end = Math.max(27, 18 + widthOf(ps) + 2);
  return both((s) => [
    ...line([[0, y, z], [s * 2.4, y, z], [s * 5.8, y + 1.7, z + 1.7], [s * 9.4, y - 0.8, z - 0.8], [s * 12, y, z], [s * 17, y, z]], 0.72, "steel", { knurl: 1 }),
    cyl([s * 16.4, y, z], [s * 17.6, y, z], 1.7, "steel"), cyl([s * 17.4, y, z], [s * end, y, z], 1.02, "steel"),
    ...sidePlates(ps, s, 18, y, z, t),
  ]);
}

export const MODELS = {
  hicable: (w, unit) => [
    ...stackFrame(-22, 86, w, unit, 0), cyl([0, 2, -15], [0, 85, -15], 1.1, "steel"), box(-1.5, 84, -22, 1.5, 87, -14, "paint"),
    box(-13, 0, -20, 13, 2, 20, "vinyl"), box(-2.6, 71, -17.5, 2.6, 79, -12.5, "paint"), cyl([-0.9, 75, -9.5], [0.9, 75, -9.5], 3.2, "steel"),
    cyl([0, 74, -6.6], [0, 55, -2], 0.45, "steel"), cyl([-1.8, 54, -2], [1.8, 54, -2], 2, "paint"),
    ...both((s) => line([[0, 54, -2], [s * 7, 54, -2], [s * 13, 49.5, -2]], 1.05, "steel", { knurl: 1 })),
  ],
  pecdeck: (w, unit) => [
    ...stackFrame(-28, 72, w, unit, 0), box(-1.5, 0, -28, 1.5, 2.5, 20, "paint"), box(-11, 0, 18, 11, 2, 21, "paint"), post(0, 4, 17),
    box(-7, 17, -5, 7, 20, 12, "vinyl"), ...pad([23, -8], [52, -10], 6), box(-1.5, 40, -27, 1.5, 43, -11, "paint"),
    box(-9, 69, -28, 9, 72, -8, "paint"),
    ...both((s) => [
      cyl([s * 7, 66, -10], [s * 7, 73, -10], 2.4, "steel"),
      ...line([[s * 7, 68, -10], [s * 27, 68, 8], [s * 27, 29, 8]], 1.5, "paint"),
      cyl([s * 23.5, 31, 6], [s * 23.5, 52, 6], 3.4, "vinyl"), cyl([s * 22, 55, 9], [s * 22, 64, 9], 1.1, "steel", { knurl: 1 }),
      cyl([s * 27, 59.5, 8], [s * 22, 59.5, 9], 0.9, "steel"),
    ]),
  ],
  mat: (w, unit) => [
    box(-14, 0, -30, 14, 1.5, 34, "vinyl"), cyl([-14, 3.6, -31], [14, 3.6, -31], 3.6, "vinyl"), cyl([-14.2, 3.6, -31], [14.2, 3.6, -31], 1.3, "dark"),
    ...[-14, 2, 18].map((z) => box(-14, 1.5, z, 14, 1.62, z + 0.9, "dark")), ...(w > 0 ? flat(w, unit, 0, 10, 1.5) : []),
  ],
  kettlebell: (w, unit) => {
    const r = 4 + Math.min(100, inPounds(w, unit)) / 60;
    const y = r * 0.93;
    const h = y + r * 0.72;
    return [
      ...ball(0, y, 0, r, "iron"), cyl([0, 0, 0], [0, 1.2, 0], r * 0.62, "iron"),
      cyl([0, y, r * 0.8], [0, y, r * 1.0], r * 0.42, "steel"),
      ...line([[-r * 0.62, h - 0.6, 0], [-r * 0.82, h + r * 0.55, 0], [-r * 0.58, h + r * 0.92, 0], [r * 0.58, h + r * 0.92, 0], [r * 0.82, h + r * 0.55, 0], [r * 0.62, h - 0.6, 0]], r * 0.17, "steel"),
      ...ball(-r * 0.58, h + r * 0.92, 0, r * 0.17, "steel", 8), ...ball(r * 0.58, h + r * 0.92, 0, r * 0.17, "steel", 8),
      ...ball(-r * 0.82, h + r * 0.55, 0, r * 0.17, "steel", 8), ...ball(r * 0.82, h + r * 0.55, 0, r * 0.17, "steel", 8),
    ];
  },
  dips: (w, unit) => {
    const ps = plateSizes(w * 2, unit, 0);
    return [
      ...both((s) => [
        post(s * 13, -16, 60), post(s * 13, 16, 52), box(s * 13 - 1.3, 0, -20, s * 13 + 1.3, 2.5, 22, "paint"),
        cyl([s * 13, 53, -16], [s * 13, 53, 25], 1.2, "steel", { knurl: 1 }), box(s * 13 - 1.7, 51.4, 8, s * 13 + 1.7, 54.6, 23, "vinyl"),
        cyl([s * 13, 52, 0], [0, 32, 0], 0.55, "steel", { chain: 1 }),
      ]),
      box(-13, 57, -17.3, 13, 60, -14.7, "paint"), box(-13, 0, -17.3, 13, 2.5, -14.7, "paint"), box(-7, 38, -14.5, 7, 60, -12, "vinyl"),
      ...ps.reduce((o, p) => {
        const z = o.z;
        o.z += PT[p] + 0.15;
        o.g.push(cyl([0, 26, z], [0, 26, z + PT[p]], PR[p] * 1.25, "iron", { plate: String(p) }));
        return o;
      }, { g: [], z: -2 }).g,
      cyl([0, 26, -4], [0, 26, 4], 1, "steel"),
    ];
  },
  ezbar: (w, unit, t) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 10 : 25);
    return ezBar(w, unit, ps.length ? PR[ps[0]] : 2, 0, t);
  },
  preacher: (w, unit, t) => [
    ...pad([37, -3], [24, 12], 12), cyl([-12, 38, -4.6], [12, 38, -4.6], 2.4, "vinyl"), post(0, 2, 30), box(-13, 0, 8, 13, 2.5, 11, "paint"),
    box(-1.5, 0, -28, 1.5, 2.5, 10, "paint"), box(-11, 0, -28, 11, 2.5, -25, "paint"), post(0, -21, 16), box(-6.5, 16, -28, 6.5, 19, -14, "vinyl"),
    ...both((s) => [cyl([s * 9, 24, 8], [s * 9, 33, 17], 1.1, "paint"), cyl([s * 9, 33, 17], [s * 9, 36, 19], 1.1, "steel")]),
    box(-10, 22, 6.5, 10, 24.5, 9, "paint"), ...ezBar(w, unit, 34.5, 16.5, t),
  ],
  hipthrust: (w, unit, t) => [
    box(-20, 13, -26, 20, 17, -14, "vinyl"), box(-18, 11, -24, 18, 13, -16, "paint"),
    ...both((s) => [box(s * 15 - 1.3, 0, -26, s * 15 + 1.3, 11, -23, "paint"), box(s * 15 - 1.3, 0, -17, s * 15 + 1.3, 11, -14, "paint")]),
    ...barbell(w, unit, 8.9, 6, t), cyl([-8.5, 8.9, 6], [8.5, 8.9, 6], 2.9, "vinyl"),
  ],
  thrustmachine: (w, unit, t) => [
    ...feet(17, -32, 36), box(-17, 0, -32, 17, 2.5, -29, "paint"), box(-17, 0, 33, 17, 2.5, 36, "paint"),
    post(-17, -26, 24), post(17, -26, 24), ...pad([17, -14], [31, -25], 11), box(-11, 9, -14, 11, 12, 0, "vinyl"), post(0, -7, 9),
    ...pad([4, 24], [22, 34], 13, "paint"), post(-10, 34, 20), post(10, 34, 20),
    ...both((s) => cyl([s * 17, 23, -26], [s * 17, 27, 8], 1.4, "paint")), cyl([-17, 26, 4], [17, 26, 4], 1.2, "paint"), cyl([-11, 26, 4], [11, 26, 4], 3.8, "vinyl"),
    ...pegs(w, unit, 19, 27, 8, t),
  ],
  seatedcurl: (w, unit) => {
    const [y, z] = swing(21, 13, 20, 96);
    return [
      ...stackFrame(-32, 62, w, unit, 0), box(-1.5, 0, -32, 1.5, 2.5, 22, "paint"), box(-11, 0, 20, 11, 2.5, 23, "paint"), post(0, 8, 20),
      box(-8, 20, -12, 8, 23, 11, "vinyl"), ...pad([26, -15], [50, -23], 7), box(-1.5, 30, -31, 1.5, 33, -18, "paint"),
      cyl([-11, 21, 13], [11, 21, 13], 1.7, "steel"), cyl([-10, 21, 13], [-10, y, z], 1.4, "paint"), cyl([10, 21, 13], [10, y, z], 1.4, "paint"),
      cyl([-10, y + 1, z], [10, y + 1, z], 2.9, "vinyl"),
      cyl([10, 14, 5], [10, 33, 5], 1.2, "paint"), cyl([-10, 32, 5], [10, 32, 5], 3, "vinyl"), cyl([-10, 14, 5], [-10, 33, 5], 1.2, "paint"),
    ];
  },
  seatedcalf: (w, unit, t) => [
    box(-1.5, 0, -24, 1.5, 2.5, 26, "paint"), box(-11, 0, -24, 11, 2.5, -21, "paint"), box(-12, 0, 24, 12, 2.5, 27, "paint"),
    post(0, -15, 16), box(-8, 16, -22, 8, 19.5, -8, "vinyl"), box(-12, 2.5, 9, 12, 7, 14, "vinyl"), post(0, 21, 26),
    cyl([0, 27, 22], [0, 27, -1], 1.5, "paint"), cyl([-12, 26, 2], [12, 26, 2], 1.1, "steel"),
    ...both((s) => cyl([s * 3, 25.5, 2], [s * 12, 25.5, 2], 3.4, "vinyl")), cyl([-6, 27, -5], [6, 27, -5], 1, "steel", { knurl: 1 }), cyl([0, 27, -1], [0, 27, -5], 1, "steel"),
    ...pegs(w, unit, 5, 29, 19, t),
  ],
  csrow: (w, unit) => [
    ...stackFrame(-38, 66, w, unit, 0), box(-1.5, 0, -38, 1.5, 2.5, 26, "paint"), box(-11, 0, 23, 11, 2.5, 26, "paint"),
    post(0, 14, 16), box(-7, 16, 6, 7, 19, 22, "vinyl"), post(0, -6, 30), ...pad([27, -4], [47, -4], 6), box(-1.5, 36, -8, 1.5, 39, -5, "paint"),
    box(-1.5, 28, -36, 1.5, 31, -6, "paint"), box(-12, 60, -36, 12, 63, -20, "paint"), cyl([-15, 61, -19], [15, 61, -19], 1.6, "steel"),
    ...both((s) => [
      ...line([[s * 14, 61, -19], [s * 14, 40, -12], [s * 14, 38, 3]], 1.3, "paint"), cyl([s * 14, 32, 3], [s * 14, 44, 3], 1.15, "steel", { knurl: 1 }),
      cyl([s * 14, 38, 3], [s * 6.5, 38, 6], 1.05, "steel", { knurl: 1 }), box(s * 8 - 4, 4, -18, s * 8 + 4, 13, -16, "steel"),
    ]),
  ],
  landmine: (w, unit) => {
    const a = [0, 3.4, -36];
    const b = [0, 20, 36];
    const at = (k) => a.map((v, i) => v + (b[i] - v) * k);
    const ps = plateSizes(w * 2, unit, 0).reverse().reverse();
    const d = b.map((v, i) => v - a[i]);
    return [
      box(-10, 0, -44, 10, 1.6, -28, "paint"), cyl([0, 1.6, -36], [0, 5, -36], 3.2, "steel"), cyl(at(-0.02), at(0.72), 0.75, "steel", { knurl: 1 }),
      cyl(at(0.72), at(0.74), 1.8, "steel"), cyl(at(0.73), at(1.02), 1.05, "steel"), ...threaded(ps, at(0.75), d),
      ...both((s) => [cyl(at(0.55), [s * 6, 19, 1], 0.95, "steel"), cyl([s * 6, 19, 0], [s * 6, 20.5, 10], 1.15, "steel", { knurl: 1 })]),
    ];
  },
  trapbar: (w, unit, t) => {
    const y = 8.9;
    const ps = plateSizes(w, unit, unit === "kg" ? 25 : 55);
    const end = Math.max(40, 28 + widthOf(ps) + 3);
    return both((s) => [
      ...line([[0, y, s * 15], [12, y, s * 15], [25, y, 0]], 1.05, "steel"), ...line([[0, y, s * 15], [-12, y, s * 15], [-25, y, 0]], 1.05, "steel"),
      cyl([s * 12, y, -15], [s * 12, y, 15], 0.85, "steel"),
      ...line([[s * 12, y, -7], [s * 12, y + 5, -5.5], [s * 12, y + 5, 5.5], [s * 12, y, 7]], 0.95, "paint"),
      cyl([s * 25, y, 0], [s * 27, y, 0], 1.8, "steel"), cyl([s * 26, y, 0], [s * end, y, 0], 1.02, "steel"), ...sidePlates(ps, s, 28, y, 0, t),
    ]);
  },
  hips: (w, unit) => [
    ...stackFrame(-30, 62, w, unit, 0), box(-1.5, 0, -30, 1.5, 2.5, 20, "paint"), box(-9, 0, 18, 9, 2.5, 21, "paint"), post(0, 2, 17),
    box(-8, 17, -12, 8, 20, 8, "vinyl"), ...pad([24, -14], [50, -22], 7), box(-1.5, 30, -29, 1.5, 33, -17, "paint"),
    ...both((s) => [
      cyl([s * 4, 12, 8], [s * 4, 17, 8], 2, "steel"), ...line([[s * 4, 14, 8], [s * 21, 14, 20], [s * 24, 7, 28]], 1.5, "paint"),
      box(s * 17 - 2, 15, 9, s * 17 + 2, 26, 20, "vinyl"), cyl([s * 24, 7, 28], [s * 17, 7, 30], 1.6, "steel"),
      cyl([s * 10, 18, -6], [s * 10, 26, -6], 0.9, "steel", { knurl: 1 }),
    ]),
  ],
  assisted: (w, unit) => [
    ...stackFrame(-26, 92, w, unit, 0), ...both((s) => [
      post(s * 19, -8, 92), box(s * 19 - 1.3, 0, -26, s * 19 + 1.3, 2.5, 20, "paint"), box(s * 19 - 1.3, 89, -26, s * 19 + 1.3, 92, 12, "paint"),
      cyl([s * 19, 53, -8], [s * 13, 53, -4], 1.1, "steel"), cyl([s * 13, 53, -6], [s * 13, 53, 15], 1.25, "steel", { knurl: 1 }),
      cyl([s * 11, 90, 12], [s * 25, 86, 14], 1.1, "steel", { knurl: 1 }), box(s * 14 - 4, 12, 6, s * 14 + 4, 14, 14, "steel"),
      cyl([s * 7, 90, 2], [s * 7, 90, 14], 1, "steel", { knurl: 1 }),
    ]),
    box(-19, 89, -1.3, 19, 92, 1.3, "paint"), cyl([-19, 90, 12], [19, 90, 12], 1.1, "steel"), box(-10, 29, -6, 10, 33, 12, "vinyl"),
    cyl([-6, 28, -22], [-6, 28, 8], 1.3, "paint"), cyl([6, 28, -22], [6, 28, 8], 1.3, "paint"), box(-19, 0, 17, 19, 2.5, 20, "paint"),
  ],
  backext: (w, unit) => [
    ...feet(11, -32, 22), box(-11, 0, -32, 11, 2.5, -29, "paint"), box(-11, 0, 19, 11, 2.5, 22, "paint"),
    cyl([0, 5, -26], [0, 34, 10], 1.7, "paint"), post(0, 10, 32), post(0, -26, 6), ...both((s) => [
      ...pad([32, 5], [39, 13.5], 4.6).map((p) => ({ ...p, a: [p.a[0] + s * 5.6, p.a[1], p.a[2]] })),
      cyl([s * 10, 30, 15], [s * 10, 40, 21], 1, "steel", { knurl: 1 }), cyl([s * 10, 30, 15], [0, 28, 10], 1, "paint"),
    ]),
    cyl([-9, 17, -20], [9, 17, -20], 3, "vinyl"), cyl([0, 9, -21], [0, 17, -20], 1.2, "paint"), ...pad([4, -33], [10, -27], 9, "paint"),
    ...(w > 0 ? flat(w, unit, 0, 32) : []),
  ],
  beltsquat: (w, unit, t) => [
    ...both((s) => [box(s * 12.5 - 7.5, 0, -14, s * 12.5 + 7.5, 9, 24, "vinyl"), post(s * 14, -20, 52), cyl([s * 14, 50, -20], [s * 9, 50, -8], 1.1, "steel", { knurl: 1 })]),
    box(-14, 0, -22, 14, 3, -19, "paint"), cyl([-14, 50, -20], [14, 50, -20], 1.2, "paint"),
    cyl([0, 10, -20], [0, 8, 36], 1.6, "paint"), cyl([0, 9, 5], [0, 25, 5], 0.6, "steel", { chain: 1 }), cyl([0, 25, 5], [-6, 31, 5.5], 0.6, "steel", { chain: 1 }), cyl([0, 25, 5], [6, 31, 5.5], 0.6, "steel", { chain: 1 }),
    ...[0, 1.3, 2.6, 3.9].flatMap((h) => ring(18, (q) => [Math.cos(q) * 9.5, 33 + h - Math.sin(q) * 3, -1 + Math.sin(q) * 7.5], 0.75, "vinyl")),
    ...pegs(w, unit, 5, 9, 33, t),
  ],
  armmachine: (w, unit) => [
    ...stackFrame(-34, 62, w, unit, 0), box(-1.5, 0, -34, 1.5, 2.5, 20, "paint"), box(-11, 0, 17, 11, 2.5, 20, "paint"), post(0, -14, 17),
    box(-7, 17, -21, 7, 20, -7, "vinyl"), post(0, 6, 28), ...pad([37, 1], [27, 13], 11),
    cyl([-14, 29, 13], [14, 29, 13], 1.7, "steel"), ...both((s) => [cyl([s * 13, 29, 13], [s * 13, 38, 27], 1.4, "paint")]),
    cyl([-13, 38, 27], [13, 38, 27], 1.1, "steel", { knurl: 1 }),
  ],
  pendulum: (w, unit, t) => [
    ...feet(15, -34, 34), box(-15, 0, -34, 15, 2.5, -31, "paint"), box(-15, 0, 31, 15, 2.5, 34, "paint"), post(-15, -28, 84), post(15, -28, 84), box(-15, 81, -29, 15, 84, -26, "paint"),
    cyl([-16, 80, -27], [16, 80, -27], 1.8, "steel"), ...both((s) => line([[s * 10, 80, -27], [s * 10, 58, 0], [s * 10, 30, -8]], 1.4, "paint")),
    ...pad([30, -6], [58, 3], 8), ...both((s) => [cyl([s * 4, 59, 10], [s * 11, 59, 10], 3, "vinyl"), cyl([s * 7, 60, 2], [s * 7, 59, 9], 1.1, "paint")]),
    ...pad([5, 10], [19, 30], 13, "paint"), post(-11, 30, 19), post(11, 30, 19), cyl([-10, 82, -27], [-10, 88, -40], 1.4, "paint"), cyl([10, 82, -27], [10, 88, -40], 1.4, "paint"),
    ...pegs(w, unit, 13, 40, -5, t),
  ],
  latraise: (w, unit) => [
    ...stackFrame(-28, 66, w, unit, 0), box(-1.5, 0, -28, 1.5, 2.5, 20, "paint"), box(-10, 0, 18, 10, 2.5, 21, "paint"), post(0, 2, 17),
    box(-7, 17, -7, 7, 20, 11, "vinyl"), ...pad([24, -9], [48, -11], 6), box(-1.5, 40, -27, 1.5, 43, -11, "paint"), box(-12, 51, -28, 12, 54, -12, "paint"),
    ...both((s) => [
      cyl([s * 10, 52, -13], [s * 10, 52, -7], 2.4, "steel"), ...line([[s * 10, 52, -8], [s * 21, 38, -8], [s * 21, 38, 6]], 1.4, "paint"),
      cyl([s * 18.5, 40, -5], [s * 18.5, 40, 6], 3.3, "vinyl"), cyl([s * 21, 38, 6], [s * 16, 32, 13], 1, "steel", { knurl: 1 }),
    ]),
  ],
  abcrunch: (w, unit) => [
    ...stackFrame(-30, 70, w, unit, 0), box(-1.5, 0, -30, 1.5, 2.5, 26, "paint"), box(-10, 0, 23, 10, 2.5, 26, "paint"), post(0, 0, 17),
    box(-7, 17, -8, 7, 20, 10, "vinyl"), ...pad([24, -10], [42, -13], 7), box(-1.5, 30, -29, 1.5, 33, -13, "paint"),
    cyl([-12, 58, -18], [12, 58, -18], 1.7, "steel"), box(-1.5, 56.5, -29, 1.5, 59.5, -18, "paint"),
    ...both((s) => [
      ...line([[s * 11, 58, -18], [s * 11, 62, -4], [s * 7, 50, 2]], 1.4, "paint"), cyl([s * 2.5, 49, 2], [s * 9, 49, 2], 3.2, "vinyl"),
      cyl([s * 7, 60, 4], [s * 7, 52, 7], 1, "steel", { knurl: 1 }), cyl([s * 11, 62, -4], [s * 7, 60, 4], 1, "steel"),
    ]),
    cyl([0, 4, 12], [0, 12, 22], 1.3, "paint"), cyl([-9, 12, 22], [9, 12, 22], 2.8, "vinyl"),
  ],
  kickback: (w, unit) => [
    ...stackFrame(-34, 64, w, unit, 0), box(-1.5, 0, -34, 1.5, 2.5, 30, "paint"), box(-13, 0, 4, 4, 5, 26, "vinyl"), box(-13, 0, 27, 13, 2.5, 30, "paint"),
    post(0, -10, 44), ...pad([40, -6], [50, -14], 8), ...both((s) => cyl([s * 10, 42, -16], [s * 10, 50, -9], 1.1, "steel", { knurl: 1 })), cyl([-10, 44, -14], [10, 44, -14], 1.1, "paint"),
    cyl([10, 36, -10], [15, 36, -10], 2.6, "steel"), cyl([0, 36, -10], [12, 36, -10], 1.5, "paint"),
    ...line([[14, 36, -10], [14, 14, 14], [14, 16, 22]], 1.5, "paint"), ...pad([10, 20], [22, 26], 5, "steel").map((p) => ({ ...p, a: [p.a[0] + 9, p.a[1], p.a[2]] })),
  ],
  standcurl: (w, unit) => {
    const [y, z] = swing(27, 2, 21, 62);
    return [
      ...stackFrame(-28, 64, w, unit, 0), box(-1.5, 0, -28, 1.5, 2.5, 20, "paint"), box(-13, 0, -8, 2, 5, 14, "vinyl"), box(-13, 0, 18, 13, 2.5, 21, "paint"),
      post(0, -10, 48), ...pad([28, -6], [40, -6], 9), ...pad([44, -7], [52, -12], 8), ...both((s) => cyl([s * 9, 50, -14], [s * 13, 50, -4], 1.1, "steel", { knurl: 1 })), cyl([-9, 50, -14], [9, 50, -14], 1.1, "steel"),
      cyl([2, 27, -4], [13, 27, 2], 1.6, "paint"), cyl([11, 27, 2], [15, 27, 2], 2.6, "steel"), cyl([13, 27, 2], [13, y, z], 1.4, "paint"), cyl([3, y, z], [14, y, z], 3, "vinyl"),
    ];
  },
  ghd: (w, unit) => [
    ...feet(14, -36, 28), box(-14, 0, -36, 14, 2.5, -33, "paint"), box(-14, 0, 25, 14, 2.5, 28, "paint"),
    ...both((s) => [
      post(s * 14, 8, 40), post(s * 14, -26, 46), box(s * 14 - 1.3, 32, -28, s * 14 + 1.3, 34.5, 12, "paint"),
      cyl([s * 1.2, 41, 6], [s * 12, 41, 6], 6.6, "vinyl"), cyl([s * 1.2, 40, 13], [s * 12, 40, 13], 4.6, "vinyl"),
    ]),
    cyl([-14, 38, 8], [14, 38, 8], 1.4, "paint"), box(-12, 32, -36, 12, 52, -34, "steel"), box(-14, 40, -36, 14, 42.5, -25, "paint"),
    cyl([-10, 47, -24], [10, 47, -24], 2.7, "vinyl"), cyl([-10, 37, -24], [10, 37, -24], 2.7, "vinyl"), cyl([-14, 42, -24], [14, 42, -24], 1, "steel"),
    ...(w > 0 ? flat(w, unit, 0, 38) : []),
  ],
  reversehyper: (w, unit, t) => [
    ...feet(15, -28, 28), box(-15, 0, -28, 15, 2.5, -25, "paint"), post(-15, -20, 44), post(15, -20, 44), post(-15, 14, 44), post(15, 14, 44),
    box(-16.3, 43, -24, 16.3, 45, 16, "paint"), box(-11, 45, -24, 11, 49, 16, "vinyl"), ...both((s) => cyl([s * 13, 47, -24], [s * 13, 47, -32], 1, "steel", { knurl: 1 })),
    cyl([-15, 41, 6], [15, 41, 6], 1.7, "steel"), ...both((s) => cyl([s * 6, 41, 6], [s * 6, 13, 16], 1.4, "paint")), cyl([-7, 10, 17], [7, 10, 17], 3, "vinyl"),
    ...pegs(w, unit, 6, 20, 13.5, t),
  ],
  pullover: (w, unit) => [
    ...stackFrame(-30, 70, w, unit, 0), box(-1.5, 0, -30, 1.5, 2.5, 22, "paint"), box(-11, 0, 19, 11, 2.5, 22, "paint"), post(0, 2, 19),
    box(-7, 19, -7, 7, 22, 11, "vinyl"), ...pad([26, -9], [52, -13], 6), box(-1.5, 38, -29, 1.5, 41, -12, "paint"), cyl([-17, 46, -8], [-11, 46, -8], 2.6, "steel"), cyl([11, 46, -8], [17, 46, -8], 2.6, "steel"),
    box(-16, 45, -28, -13, 48, -8, "paint"), box(13, 45, -28, 16, 48, -8, "paint"),
    ...both((s) => [cyl([s * 16, 46, -8], [s * 16, 74, 12], 1.4, "paint"), ...pad([53, -1], [63, 6], 2.6).map((p) => ({ ...p, a: [p.a[0] + s * 13, p.a[1], p.a[2]] }))]),
    cyl([-16, 74, 12], [16, 74, 12], 1.2, "steel", { knurl: 1 }),
  ],
  shrug: (w, unit, t) => [
    ...feet(20, -30, 26), box(-20, 0, -30, 20, 2.5, -27, "paint"), post(-20, -26, 26), post(20, -26, 26), cyl([-21, 25, -26], [21, 25, -26], 1.6, "steel"),
    ...both((s) => [cyl([s * 17, 25, -26], [s * 17, 22, 24], 1.6, "paint"), cyl([s * 17, 22, 4], [s * 12, 27, 4], 1.1, "steel"), cyl([s * 12, 27, -3], [s * 12, 27, 11], 1.15, "steel", { knurl: 1 }), post(s * 17, 18, 20)]),
    ...pegs(w, unit, 19, 22, 20, t).filter((p) => !(p.a[0] === 0)), box(-10, 0, -8, 10, 2, 16, "vinyl"),
  ],
  dipmachine: (w, unit) => [
    ...pressMachine(w, unit, 0, 17, (s) => [[s * 15, 30, -20], [s * 15, 30, 9]]), cyl([-16, 30, -20], [16, 30, -20], 1.6, "steel"),
  ].filter((p) => !(p.knurl)).concat(both((s) => [cyl([s * 15, 30, 0], [s * 10.5, 32, 0], 1, "steel"), cyl([s * 10.5, 32, -5], [s * 10.5, 32, 7], 1.2, "steel", { knurl: 1 }), post(s * 15, -20, 31), box(s * 15 - 1.3, 0, -28, s * 15 + 1.3, 2.5, -10, "paint")])),
  rotary: (w, unit) => [
    ...stackFrame(-30, 66, w, unit, 0), box(-1.5, 0, -30, 1.5, 2.5, 18, "paint"), box(-11, 0, 15, 11, 2.5, 18, "paint"), cyl([0, 2, 0], [0, 15, 0], 2.2, "steel"), cyl([0, 14, 0], [0, 16.5, 0], 9, "paint"),
    cyl([0, 16.5, 0], [0, 20, 0], 8, "vinyl"), ...both((s) => [box(s * 6 - 1.6, 20, 6, s * 6 + 1.6, 26, 14, "vinyl"), cyl([s * 13, 50, 2], [s * 13, 34, 2], 3, "vinyl"), cyl([s * 13, 52, 2], [s * 13, 52, -14], 1.4, "paint"), cyl([s * 8, 36, 12], [s * 8, 48, 12], 1, "steel", { knurl: 1 }), cyl([s * 13, 42, 5], [s * 8, 42, 12], 1, "steel")]),
    cyl([-13, 52, -14], [13, 52, -14], 1.6, "paint"), box(-1.5, 50.5, -29, 1.5, 53.5, -13, "paint"),
  ],
  situp: (w, unit) => [
    ...pad([13, -28], [30, 18], 7), cyl([0, 11, -26], [0, 27, 18], 1.4, "paint"), post(0, 18, 28), box(-12, 0, 16, 12, 2.5, 19, "paint"), post(0, -22, 12), box(-12, 0, -24, 12, 2.5, -21, "paint"), box(-1.5, 0, -22, 1.5, 2.5, 18, "paint"),
    cyl([0, 28, 18], [0, 40, 24], 1.3, "paint"), cyl([-9, 39, 24], [9, 39, 24], 3, "vinyl"), cyl([-9, 24, 28], [9, 24, 28], 3, "vinyl"), cyl([0, 26, 18], [0, 24, 28], 1.3, "paint"),
    ...(w > 0 ? flat(w, unit, 16, -14) : []),
  ],
  flatbench: (w, unit) => [
    box(-6, 14.5, -24, 6, 18, 24, "vinyl"), box(-1.5, 12, -22, 1.5, 14.5, 22, "paint"), post(0, -18, 12), post(0, 18, 12), box(-10, 0, -19.3, 10, 2.5, -16.7, "paint"), box(-10, 0, 16.7, 10, 2.5, 19.3, "paint"),
    ...(w > 0 ? flat(w, unit, 17, 0) : []),
  ],
  abwheel: () => [
    cyl([-2.1, 4, 0], [-0.7, 4, 0], 4, "iron", { plate: "5" }), cyl([0.7, 4, 0], [2.1, 4, 0], 4, "iron", { plate: "5" }), cyl([-1, 4, 0], [1, 4, 0], 2.6, "steel"),
    cyl([-8, 4, 0], [8, 4, 0], 0.5, "steel"), ...both((s) => [cyl([s * 3, 4, 0], [s * 8.4, 4, 0], 0.95, "paint"), cyl([s * 2.6, 4, 0], [s * 3.1, 4, 0], 1.35, "steel"), cyl([s * 8.3, 4, 0], [s * 8.8, 4, 0], 1.3, "steel")]),
  ],
  farmers: (w, unit) => [-11, 11].flatMap((x) => {
    const ps = plateSizes(w * 2, unit, 0);
    const y = ps.length ? PR[ps[0]] : 3;
    return [
      cyl([x, y, -32], [x, y, 32], 1.3, "steel"), ...line([[x, y, -9], [x, y + 13, -9], [x, y + 13, 9], [x, y, 9]], 1.1, "paint"), cyl([x, y + 13, -6], [x, y + 13, 6], 1.4, "steel", { knurl: 1 }),
      cyl([x, y, 19], [x, y, 20.4], 1.9, "steel"), cyl([x, y, -20.4], [x, y, -19], 1.9, "steel"), ...threaded(ps, [x, y, 20.6], [0, 0, 1]), ...threaded(ps, [x, y, -20.6], [0, 0, -1]),
    ];
  }),
  sled: (w, unit) => [
    ...both((s) => [box(s * 12 - 2, 0, -22, s * 12 + 2, 3.5, 22, "steel"), cyl([s * 12, 3, 22], [s * 12, 7, 27], 1.9, "steel"), cyl([s * 12, 3, -16], [s * 12, 44, -20], 1.5, "paint"), cyl([s * 12, 44, -20], [s * 12, 44.8, -20], 1.5, "steel")]),
    box(-12, 3.5, -4, 12, 5.5, 16, "paint"), box(-12, 3.5, -18, 12, 5.5, -14, "paint"), cyl([-12, 20, -18], [12, 20, -18], 1.2, "paint"),
    cyl([0, 5, 6], [0, 26, 6], 1.05, "steel"), ...flat(w, unit, 0, 6, 5.5),
  ],
  straps: () => [
    post(-24, 0, 90), post(24, 0, 90), box(-25.3, 0, -14, -22.7, 2.5, 14, "paint"), box(22.7, 0, -14, 25.3, 2.5, 14, "paint"), box(-24, 87, -1.3, 24, 90, 1.3, "paint"),
    ...both((s) => [box(s * 10 - 0.9, 38, -0.4, s * 10 + 0.9, 88, 0.4, "vinyl"), box(s * 10 - 1.6, 58, -0.9, s * 10 + 1.6, 61, 0.9, "steel"), ...ring(18, (q) => [s * 10 + Math.cos(q) * 5, 33 + Math.sin(q) * 5, 0], 0.95, "steel")]),
  ],
  safetybar: (w, unit, t) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 30 : 65);
    const y = 52.6;
    const z = 15.6;
    return [
      post(-20, -10, 78), post(20, -10, 78), post(-20, 12, 78), post(20, 12, 78), box(-21.3, 75.5, -11, 21.3, 78, -8.7, "paint"), box(-21.3, 75.5, 10.8, 21.3, 78, 13.2, "paint"),
      ...both((s) => [box(s * 20 - 1.3, 75.5, -10, s * 20 + 1.3, 78, 12, "paint"), box(s * 20 - 1.3, 0, -10, s * 20 + 1.3, 2.5, 12, "paint"), box(s * 20 - 1.3, 50, 13, s * 20 + 1.3, 51.5, 18, "steel"),
        ...line([[0, y + 2, z], [s * 12, y + 2, z], [s * 16, y, z], [s * 26, y, z]], 0.9, "steel"), cyl([s * 25.4, y, z], [s * 26.8, y, z], 1.7, "steel"),
        cyl([s * 26.6, y, z], [s * Math.max(43, 30 + widthOf(ps)), y, z], 1.02, "steel"), ...sidePlates(ps, s, 27, y, z, t),
        cyl([s * 5, y + 2, z], [s * 5, y - 1, z + 15], 2, "vinyl"), cyl([s * 5, y - 1, z + 15], [s * 5, y - 2.5, z + 20], 1, "steel", { knurl: 1 })]),
      cyl([-9, y + 2, z], [9, y + 2, z], 2.6, "vinyl"),
    ];
  },
  exball: () => ball(0, 13, 0, 13, "vinyl", 40),
  band: () => {
    const p = (q) => { const c = Math.cos(q); const s = Math.sin(q); return [Math.sign(c) * 0 + c * 5, 0, Math.sign(s) * Math.abs(s) ** 0.4 * 17]; };
    return [0.5, 1.3, 2.1, 2.9].flatMap((y) => ring(40, (q) => { const [x, , z] = p(q); return [x + Math.sin(z / 7) * 2.4, y, z]; }, 0.55, "vinyl"));
  },
  bandpost: () => [
    post(0, -4, 60), box(-10, 0, -8, 10, 2.5, 0, "paint"), box(-1.3, 0, -20, 1.3, 2.5, 12, "paint"),
    ...both((s) => [cyl([s * 2, 46, -4], [s * 3, 36, 26], 0.8, "vinyl")]), ...ring(10, (q) => [Math.cos(q) * 2.4, 46, -4 + Math.sin(q) * 2.6], 0.8, "vinyl"), cyl([-6, 36, 26], [6, 36, 26], 1.2, "steel", { knurl: 1 }),
  ],
  swissbar: (w, unit, t) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 20 : 45);
    const y = PR[ps[0]] ?? 4;
    return both((s) => [
      cyl([0, y, s * 5], [22, y, s * 5], 1, "steel"), cyl([0, y, s * 5], [-22, y, s * 5], 1, "steel"), cyl([s * 22, y, -5], [s * 22, y, 5], 1.1, "steel"),
      ...[5, 11, 17].map((x) => cyl([s * x, y, -5], [s * (x + 1.5), y, 5], 1, "paint")), cyl([s * 22, y, 0], [s * 38, y, 0], 1.02, "steel"), ...sidePlates(ps, s, 24, y, 0, t),
    ]);
  },
  fourhip: (w, unit) => {
    const [y, z] = swing(38, 0, 24, 30);
    return [
      ...stackFrame(-28, 70, w, unit, 0), box(-1.5, 0, -28, 1.5, 2.5, 18, "paint"), box(-14, 0, -10, 8, 5, 14, "vinyl"), box(-13, 0, 16, 13, 2.5, 19, "paint"), cyl([13, 38, -8], [13, 38, 2], 4.4, "steel"), post(13, -10, 40), box(-10, 36, -28, 14, 39, -25, "paint"), box(12, 36, -28, 14.6, 39, -8, "paint"),
      cyl([13, 38, 1], [13, y, z], 1.4, "paint"), cyl([1, y, z], [13, y, z], 3, "vinyl"), ...both((s) => cyl([s * 9, 48, -24], [s * 9, 48, -8], 1.1, "steel", { knurl: 1 })), box(-9, 46.5, -26, 9, 49.5, -23, "paint"),
    ];
  },
};

const tall = { yaw: -42, pitch: 10, d: 250, at: [0, 33, -4], f: 3.6 };
export const CAMS = {
  hicable: { yaw: -40, pitch: 9, d: 270, at: [0, 44, -5], f: 3.55 }, pecdeck: { yaw: -13, pitch: 9, d: 250, at: [0, 36, -4], f: 3.6 },
  mat: { yaw: -52, pitch: 20, d: 180, at: [0, 3, 0], f: 3.7 }, kettlebell: { yaw: -28, pitch: 12, d: 60, at: [0, 6.6, 0], f: 4.2 },
  dips: { yaw: -34, pitch: 11, d: 220, at: [0, 29, 0], f: 3.9 }, ezbar: { yaw: -16, pitch: 30, d: 120, at: [0, 5, 0], f: 3.9 },
  preacher: { yaw: -40, pitch: 14, d: 180, at: [0, 20, -2], f: 3.7 }, hipthrust: { yaw: -36, pitch: 15, d: 180, at: [0, 9, -6], f: 3.4 },
  thrustmachine: { yaw: -46, pitch: 14, d: 200, at: [0, 15, 2], f: 3.6 }, seatedcurl: { yaw: -52, pitch: 11, d: 230, at: [0, 30, -4], f: 3.6 },
  seatedcalf: { yaw: -54, pitch: 14, d: 160, at: [0, 16, 0], f: 3.7 }, csrow: { yaw: -62, pitch: 10, d: 250, at: [0, 32, -6], f: 3.6 },
  landmine: { yaw: -62, pitch: 10, d: 180, at: [0, 12, 0], f: 3.5 }, trapbar: { yaw: -30, pitch: 26, d: 180, at: [0, 7, 0], f: 3.6 },
  hips: { yaw: -14, pitch: 17, d: 220, at: [0, 29, -2], f: 3.6 }, assisted: { yaw: -32, pitch: 7, d: 290, at: [0, 45, -4], f: 3.6 },
  backext: { yaw: -58, pitch: 12, d: 180, at: [0, 20, -2], f: 3.7 }, beltsquat: { yaw: -38, pitch: 14, d: 200, at: [0, 25, 4], f: 3.8 },
  armmachine: { yaw: -48, pitch: 12, d: 230, at: [0, 30, -4], f: 3.6 }, pendulum: { yaw: -58, pitch: 10, d: 270, at: [0, 41, -2], f: 3.5 },
  latraise: { ...tall, yaw: -30, at: [0, 32, -5] }, abcrunch: { ...tall, yaw: -50, at: [0, 34, -4] }, kickback: { ...tall, yaw: 48, at: [0, 31, -2] }, standcurl: { ...tall, yaw: 58, at: [0, 31, -4] },
  ghd: { yaw: -50, pitch: 11, d: 210, at: [0, 25, -3], f: 3.7 }, reversehyper: { yaw: -48, pitch: 9, d: 200, at: [0, 25, 0], f: 3.7 }, pullover: { ...tall, yaw: -46, at: [0, 37, -5], f: 3.4 },
  shrug: { yaw: -40, pitch: 16, d: 200, at: [0, 13, -2], f: 3.4 }, dipmachine: { ...tall, at: [0, 32, -6] }, rotary: { ...tall, yaw: -20, at: [0, 32, -8], f: 3.8 },
  situp: { yaw: -58, pitch: 10, d: 180, at: [0, 20, 0], f: 3.7 }, flatbench: { yaw: -50, pitch: 14, d: 150, at: [0, 9, 0], f: 3.9 }, abwheel: { yaw: -32, pitch: 16, d: 60, at: [0, 4, 0], f: 4.6 },
  farmers: { yaw: -62, pitch: 20, d: 180, at: [0, 8, 0], f: 3.6 }, sled: { yaw: -46, pitch: 13, d: 190, at: [0, 20, 0], f: 3.7 }, straps: { yaw: -22, pitch: 5, d: 270, at: [0, 45, 0], f: 3.4 },
  safetybar: { yaw: -30, pitch: 9, d: 260, at: [0, 38, 0], f: 3.7 }, exball: { yaw: -30, pitch: 10, d: 120, at: [0, 13, 0], f: 4.4 }, band: { yaw: -50, pitch: 32, d: 100, at: [0, 0, 0], f: 4 }, bandpost: { yaw: -44, pitch: 9, d: 200, at: [0, 30, 4], f: 3.8 },
  swissbar: { yaw: -28, pitch: 26, d: 150, at: [0, 5, 0], f: 3.5 }, fourhip: { ...tall, yaw: 34, at: [0, 34, -4] },
};
