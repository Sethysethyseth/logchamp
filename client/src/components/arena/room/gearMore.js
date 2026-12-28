/* More gear for the platform, same rules as GEAR in gear.js: a function of
 * (weight, unit, t, a) giving shapes in inches, `t` 0..1 its landing, `a` 0..1
 * one rep. At t = 1 and a = 0 (or 1) it stands still. A moving part is built
 * standing and turned as one piece, so what is joined stays joined. */

import {
  along, ball, barbell, box, clamp01, cyl, drop, hyp, inPounds, pad, pegs, plateSizes, post, PR, PT,
  pulled, racked, shift, sidePlates, stackFrame, sway, widthOf,
} from "./gearParts.js";

/* ---------- small helpers ---------- */
const both = (f) => [-1, 1].flatMap(f);
/* A round bar across, `half` to each side of the middle. */
const rod = (half, y, z, r, m, extra) => cyl([-half, y, z], [half, y, z], r, m, extra);
const line = (points, r, m, extra) => points.slice(1).map((p, i) => cyl(points[i], p, r, m, extra));
const ring = (n, at, r, m) => line(Array.from({ length: n + 1 }, (_, i) => at((i / n) * Math.PI * 2)), r, m);
const KNURL = { knurl: 1 };
const CHAIN = { chain: 1 };
/* Two rails along the floor. */
const feet = (x, z0, z1) => both((s) => box(s * x - 1.3, 0, z0, s * x + 1.3, 2.5, z1, "paint"));
/* One bar across the floor. */
const foot = (half, z) => box(-half, 0, z - 1.4, half, 2.5, z + 1.4, "paint");
const beam = (z0, z1, y = 0) => box(-1.5, y, z0, 1.5, y + 2.5, z1, "paint");

/* Cylinders and balls turned `deg` about a line through `at`: axis 0 runs
   across (the front goes up), 1 upright (right goes to the front), 2 front to
   back (right goes up). */
function turned(ps, axis, deg, at) {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const [i, j] = [[2, 1], [0, 2], [0, 1]][axis];
  const go = (v, o) => {
    const p = [...v];
    p[i] = o[i] + (v[i] - o[i]) * c - (v[j] - o[j]) * s;
    p[j] = o[j] + (v[i] - o[i]) * s + (v[j] - o[j]) * c;
    return p;
  };
  return ps.map((p) => ({ ...p, a: go(p.a, at), d: go(p.d, [0, 0, 0]) }));
}

/* Plates along any line from `o` in direction `d`, sliding on one after another. */
function threaded(ps, o, d, t = 1) {
  const l = hyp(...d);
  let s = 0;
  return ps.flatMap((p, i) => {
    const k = clamp01(t * (1 + ps.length * 0.35) - i * 0.35);
    const at = (v) => o.map((q, j) => q + (d[j] / l) * (v + (1 - k) ** 2 * 26));
    const from = s;
    s += PT[p] + 0.18;
    return k > 0 ? [cyl(at(from), at(from + PT[p]), PR[p], "iron", { plate: String(p) })] : [];
  });
}
/* Up, and back down with a bounce. */
const hop = (a) => (a < 0.4 ? along(a, [[0, 0], [0.4, 1]]) : drop((a - 0.4) / 0.6));
/* The added weight, lying flat; a tap hops it. */
const flat = (w, unit, x, y, z, t, a) => (w > 0 ? threaded(plateSizes(w * 2, unit, 0), [x, y + hop(a) * 7, z], [0, 1, 0], t) : []);
/* Gear with nothing to load falls in and bounces. */
const falls = (ps, t) => (t > 0 ? shift(ps, 0, drop(t) * 22, 0) : []);
/* A rep that starts at the top: down, and back up. */
const dipped = (a) => along(a, [[0, 0], [0.42, 1], [0.54, 1], [0.9, 0], [1, 0]]);
/* One that starts at the bottom. */
const raised = (a) => along(a, [[0, 0], [0.36, 1], [0.52, 1], [0.9, 0], [1, 0]]);
/* Lifted off the floor and put down hard. */
const heaved = (a) => (a < 0.56 ? along(a, [[0, 0], [0.36, 1], [0.56, 1]]) : drop((a - 0.56) / 0.44));

/* A back pad from `a` to `b` ([y, z]) with the tube behind it that stands on the floor beam. */
function backrest(a, b, half = 6) {
  const lean = (b[1] - a[1]) / (b[0] - a[0]);
  return [...pad(a, b, half), cyl([0, 1.5, a[1] - (a[0] - 1.5) * lean - 2.6], [0, b[0], b[1] - 2.6], 1.4, "paint")];
}
/* A selector machine's floor beam and seat, its top at `y` + 3. */
const seatOn = (y, z0, z1, from) => [
  beam(from, 20), foot(10, 20), post(0, (z0 + z1) / 2, y), box(-7, y, z0, 7, y + 3, z1, "vinyl"),
];

/* ---------- gear ---------- */
export const GEAR_MORE = {
  /* the roll runs out along the floor; a tap rolls it back up a little */
  mat: (w, unit, t, a) => {
    const out = 65 * along(t, [[0, 0], [0.8, 1], [1, 1]]) - 24 * raised(a);
    const z = 34 - out;
    const r = Math.sqrt(12 + (65 - out) * 0.55);
    return [
      box(-14, 0, z, 14, 1.5, 34, "vinyl"), rod(14, r, z, r, "vinyl"), rod(14.2, r, z, r * 0.36, "dark"),
      ...[-14, 2, 18].filter((q) => q > z + r).map((q) => box(-14, 1.5, q, 14, 1.62, q + 0.9, "dark")),
      ...flat(w, unit, 0, 1.5, 16, clamp01(t * 1.6 - 0.6), a),
    ];
  },
  /* it falls in; a tap swings it */
  kettlebell: (w, unit, t, a) => {
    const r = 4 + Math.min(100, inPounds(w, unit)) / 60;
    const y = r * 0.92;
    const at = [[0.6, 0.6], [0.8, 1.15], [0.74, 1.5], [0.5, 1.72]].map(([x, h]) => [x * r, y + h * r]);
    const loop = [...at.map(([x, h]) => [-x, h, 0]), ...at.reverse().map(([x, h]) => [x, h, 0])];
    const bell = [
      ball([0, y, 0], r, "iron"), cyl([0, 0, 0], [0, 1, 0], r * 0.62, "iron"), cyl([0, y, r * 0.86], [0, y, r * 1.02], r * 0.46, "steel"),
      ...line(loop, r * 0.17, "steel"), ...loop.map((p) => ball(p, r * 0.17, "steel")),
    ];
    const swing = along(a, [[0, 0], [0.16, -22], [0.46, 48], [0.72, -14], [0.9, 0], [1, 0]]);
    return falls(turned(shift(bell, 0, along(a, [[0, 0], [0.12, 1.4], [0.8, 1.4], [0.92, 0], [1, 0]]), 0), 0, swing, [0, 26, 0]), t);
  },
  /* the weight hangs from the belt between the bars */
  dips: (w, unit, t, a) => {
    const lean = 13 * sway(clamp01((t - 0.3) / 0.7), 1.5) + 8 * sway(clamp01((a - 0.5) / 0.5), 1.5);
    const y = 27 - dipped(a) * 13;
    return [
      ...both((s) => [
        post(s * 13, -16, 60), post(s * 13, 16, 52), box(s * 13 - 1.3, 0, -20, s * 13 + 1.3, 2.5, 22, "paint"),
        cyl([s * 13, 53, -16], [s * 13, 53, 25], 1.2, "steel", KNURL), cyl([s * 13, 53, 11], [s * 13, 53, 25.4], 1.8, "vinyl"),
      ]),
      box(-13, 57, -17.3, 13, 60, -14.7, "paint"), box(-13, 0, -17.3, 13, 2.5, -14.7, "paint"), box(-7, 38, -14.5, 7, 60, -12, "vinyl"),
      ...turned(
        [
          ...both((s) => cyl([s * 13, 53, 0], [0, y + 6, 0], 0.55, "steel", CHAIN)), cyl([0, y + 6, 0], [0, y, 0], 0.7, "steel"),
          cyl([0, y, -4], [0, y, 4 + widthOf(plateSizes(w * 2, unit, 0))], 1, "steel"),
          ...threaded(plateSizes(w * 2, unit, 0), [0, y, -2], [0, 0, 1], t).map((p) => ({ ...p, r: p.r * 1.25 })),
        ],
        2, lean, [0, 53, 0]
      ),
    ];
  },
  ezbar: (w, unit, t, a) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 10 : 25);
    const up = heaved(a);
    return ezBar(w, unit, (ps.length ? PR[ps[0]] : 2) + up * 15, Math.sin(up * Math.PI) * 5, t);
  },
  /* the bar curls round the elbows, which stay on the pad */
  preacher: (w, unit, t, a) => [
    ...pad([37, -3], [24, 12], 12), rod(12, 38, -4.6, 2.4, "vinyl"), post(0, 2, 30), foot(13, 9.5), beam(-28, 10), foot(11, -26.5),
    post(0, -21, 16), box(-6.5, 16, -27, 6.5, 19, -15, "vinyl"), box(-10, 22, 6.5, 10, 24.5, 9, "paint"),
    ...both((s) => [cyl([s * 9, 23, 8], [s * 9, 33, 17], 1.1, "paint"), cyl([s * 9, 33, 17], [s * 9, 36, 19], 1.1, "steel")]),
    ...turned(ezBar(w, unit, 34.8, 16.5, t), 0, raised(a) * 78, [0, 33, 3]),
  ],
  /* a low bench behind, the padded bar in front of it */
  hipthrust: (w, unit, t, a) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 20 : 45);
    const y = (ps.length ? Math.max(3, PR[ps[0]]) : 3) + 14 * along(a, [[0, 0], [0.36, 1], [0.54, 1], [0.88, 0], [1, 0]]);
    return [
      box(-20, 13, -26, 20, 17, -14, "vinyl"), box(-18, 11, -24, 18, 13, -16, "paint"),
      ...both((s) => [box(s * 15 - 1.3, 0, -26, s * 15 + 1.3, 11, -23, "paint"), box(s * 15 - 1.3, 0, -17, s * 15 + 1.3, 11, -14, "paint")]),
      ...barbell(w, unit, y, 6, t), rod(8.5, y, 6, 2.9, "vinyl"),
    ];
  },
  /* the roller over the hips is on two plate arms that turn behind the back pad */
  thrustmachine: (w, unit, t, a) => [
    ...feet(17, -32, 36), foot(17, -30.6), foot(17, 34.6), post(-17, -26, 33), post(17, -26, 33), rod(17, 29.5, -26, 1.4, "paint"),
    rod(17, 21, -26, 1.6, "steel"),
    ...pad([15, -14], [31, -25], 11), box(-11, 5, -15, 11, 8, 2, "vinyl"), box(-17, 2.5, -8, 17, 5, -5, "paint"),
    ...pad([4, 24], [22, 34], 13, "paint"), post(-10, 34, 20), post(10, 34, 20),
    ...turned(
      [
        ...both((s) => cyl([s * 17, 21, -26], [s * 17, 21, 8], 1.4, "paint")), rod(17, 21, 4, 1.2, "paint"), rod(12, 21, 4, 3.6, "vinyl"),
        ...pegs(w, unit, 19, 21, 8, t),
      ],
      0, raised(a) * 21, [0, 21, -26]
    ),
  ],
  /* two arms on upright hinges meet in front of the chest */
  pecdeck: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-28, 72, w, unit, pull * 13), ...seatOn(17, -5, 12, -28), ...backrest([23, -8], [52, -10]), box(-9, 69, -28, 9, 72, -8, "paint"),
      ...both((s) => [
        cyl([s * 7, 66, -10], [s * 7, 73, -10], 2.4, "steel"),
        ...turned(
          [
            ...line([[s * 7, 68, -10], [s * 27, 68, 8], [s * 27, 30, 8]], 1.5, "paint"), cyl([s * 24, 31, 6], [s * 24, 52, 6], 3.4, "vinyl"),
            cyl([s * 27, 59.5, 8], [s * 22, 59.5, 9], 0.9, "steel"), cyl([s * 22, 55, 9], [s * 22, 64, 9], 1.1, "steel", KNURL),
          ],
          1, s * pull * 52, [s * 7, 0, -10]
        ),
      ]),
    ];
  },
  /* a roller under the heels and a pad over the thighs */
  seatedcurl: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-32, 62, w, unit, pull * 9), beam(-32, 22), foot(11, 21.5), post(0, 6, 20), box(-8, 20, -12, 8, 23, 11, "vinyl"),
      ...backrest([26, -15], [50, -22], 7), rod(11, 21, 13, 1.7, "steel"),
      ...turned(
        [...both((s) => cyl([s * 10, 21, 13], [s * 10, 5, 13], 1.4, "paint")), rod(10.5, 5, 13, 1, "steel"), rod(8.4, 5, 13, 2.8, "vinyl")],
        0, 94 - pull * 74, [0, 21, 13]
      ),
      ...both((s) => cyl([s * 10, 21, 13], [s * 10, 33, 5], 1.2, "paint")), rod(10, 33, 5, 1, "steel"), rod(8.4, 32, 5, 3, "vinyl"),
    ];
  },
  /* the plate arm lies over the knees and turns at the front */
  seatedcalf: (w, unit, t, a) => [
    beam(-24, 28), foot(11, -22.6), foot(12, 27), post(0, -15, 16), box(-8, 16, -22, 8, 19.5, -8, "vinyl"),
    box(-12, 2.5, 6, 12, 7, 11, "vinyl"), post(-3.4, 27, 25), post(3.4, 27, 25), rod(5, 23, 27, 1.5, "steel"),
    ...turned(
      [
        ...line([[0, 23, 27], [0, 28, 16], [0, 27, -5]], 1.5, "paint"), rod(12, 26, 0, 1.1, "steel"),
        ...both((s) => cyl([s * 3, 25, 0], [s * 12, 25, 0], 3.3, "vinyl")), rod(6, 27, -6, 1, "steel", KNURL),
        ...pegs(w, unit, 5, 28, 14.5, t),
      ],
      0, -raised(a) * 10, [0, 23, 27]
    ),
  ],
  /* you sit facing the stack, chest on the pad, and pull two arms back */
  csrow: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-38, 72, w, unit, pull * 12), beam(-38, 26), foot(11, 24.5), post(0, 14, 16), box(-7, 16, 6, 7, 19, 22, "vinyl"),
      post(0, -5, 46), ...pad([28, -2], [47, -2], 6), box(-14, 68, -38, -11, 71, -20, "paint"), box(11, 68, -38, 14, 71, -20, "paint"),
      rod(15, 69.5, -20, 1.7, "steel"), post(0, -17, 8), rod(12, 8, -17, 1.1, "steel"),
      ...both((s) => [box(s * 8 - 4, 4, -16.5, s * 8 + 4, 13, -15, "steel")]),
      ...turned(
        both((s) => [
          cyl([s * 14, 69.5, -20], [s * 14, 38, -20], 1.4, "paint"), cyl([s * 14, 32, -20], [s * 14, 44, -20], 1.2, "steel", KNURL),
          cyl([s * 14, 38, -20], [s * 7.5, 38, -20], 1.1, "steel", KNURL),
        ]),
        0, 6 + pull * 34, [0, 69.5, -20]
      ),
    ];
  },
  /* one end stays on the floor plate */
  landmine: (w, unit, t, a) => {
    const ps = plateSizes(w * 2, unit, 0);
    const rest = (Math.asin(((ps.length ? PR[ps[0]] : 1.2) - 3.1) / 56) * 180) / Math.PI;
    return [
      box(-10, 0, -44, 10, 1.6, -28, "paint"), cyl([0, 1.6, -36], [0, 5, -36], 3.2, "steel"),
      ...turned(
        [
          cyl([0, 3.4, -36], [0, 3.4, 16], 0.75, "steel", KNURL), cyl([0, 3.4, 15], [0, 3.4, 17], 1.8, "steel"),
          cyl([0, 3.4, 16], [0, 3.4, Math.max(38, 20 + widthOf(ps))], 1.05, "steel"), ...threaded(ps, [0, 3.4, 17.4], [0, 0, 1], t),
          ...both((s) => [cyl([0, 3.4, 4], [s * 6, 6, 2], 0.95, "steel"), cyl([s * 6, 6, -4], [s * 6, 6, 8], 1.15, "steel", KNURL)]),
        ],
        0, rest + heaved(a) * 17, [0, 3.4, -36]
      ),
    ];
  },
  trapbar: (w, unit, t, a) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 25 : 55);
    const y = (ps.length ? PR[ps[0]] : 1.8) + heaved(a) * 18;
    const end = Math.max(40, 28 + widthOf(ps) + 3);
    return both((s) => [
      ...both((q) => line([[0, y, s * 15], [q * 12, y, s * 15], [q * 25, y, 0]], 1.05, "steel")), cyl([s * 12, y, -15], [s * 12, y, 15], 0.85, "steel"),
      ...line([[s * 12, y, -7], [s * 12, y + 5, -5.5], [s * 12, y + 5, 5.5], [s * 12, y, 7]], 0.95, "paint"),
      cyl([s * 25, y, 0], [s * 27, y, 0], 1.8, "steel"), cyl([s * 26, y, 0], [s * end, y, 0], 1.02, "steel"), ...sidePlates(ps, s, 28, y, 0, t),
    ]);
  },
  /* the knee pads swing together on hinges under the seat */
  hips: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-30, 62, w, unit, pull * 9), beam(-30, 20), foot(9, 19.5), post(0, 2, 17), box(-8, 17, -12, 8, 20, 8, "vinyl"),
      ...backrest([24, -14], [50, -20], 7), box(-6, 11, 0, 6, 14, 8, "paint"),
      ...both((s) => [
        cyl([s * 5, 10, 7], [s * 5, 16, 7], 2.2, "steel"), cyl([s * 10, 18, -6], [s * 10, 27, -6], 0.9, "steel", KNURL),
        cyl([s * 7, 18.5, -6], [s * 10, 18.5, -6], 0.9, "steel"),
        ...turned(
          [
            ...line([[s * 5, 13, 7], [s * 20, 13, 14], [s * 24, 7, 22]], 1.5, "paint"), cyl([s * 17.6, 13, 13], [s * 17.6, 28, 13], 3.1, "vinyl"),
            cyl([s * 24, 7, 22], [s * 17, 7, 25], 1.5, "steel"),
          ],
          1, s * pull * 47, [s * 5, 0, 7]
        ),
      ]),
    ];
  },
  /* the knee pad is on two arms and sinks under you as the stack goes up */
  assisted: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const r = (14 - pull * 46) * (Math.PI / 180);
    const y = 31 + Math.sin(r) * 27;
    const z = -23 + Math.cos(r) * 27;
    return [
      ...stackFrame(-26, 92, w, unit, pull * 22), foot(19, 18.6), box(-19, 89, -1.3, 19, 92, 1.3, "paint"), rod(19, 90, 12, 1.1, "steel"),
      ...both((s) => [
        post(s * 19, -8, 92), box(s * 19 - 1.3, 0, -26, s * 19 + 1.3, 2.5, 20, "paint"), box(s * 19 - 1.3, 89, -26, s * 19 + 1.3, 92, 12, "paint"),
        cyl([s * 19, 53, -8], [s * 13, 53, -4], 1.1, "steel"), cyl([s * 13, 53, -6], [s * 13, 53, 15], 1.25, "steel", KNURL),
        cyl([s * 11, 90, 12], [s * 25, 86, 14], 1.1, "steel", KNURL), cyl([s * 7, 90, 0], [s * 7, 90, 14], 1, "steel", KNURL),
        box(s * 15.5 - 3.5, 12, -8, s * 15.5 + 3.5, 14, 2, "steel"), cyl([s * 6, 31, -23], [s * 6, y, z], 1.3, "paint"),
      ]),
      rod(10, 31, -23, 1.5, "steel"), box(-9, y, z - 9, 9, y + 4, z + 8, "vinyl"),
    ];
  },
  /* a lever at the end of the arm pad, for the curl and the triceps machine */
  armmachine: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-34, 62, w, unit, pull * 9), beam(-34, 20), foot(11, 18.6), post(0, -14, 17), box(-7, 17, -21, 7, 20, -7, "vinyl"),
      post(0, 6, 30), ...pad([37, 0], [28, 11], 10), rod(14, 29, 13, 1.7, "steel"), box(-1.5, 26, 5, 1.5, 30, 13, "paint"),
      ...turned(
        [
          ...both((s) => cyl([s * 13, 29, 13], [s * 13, 14, 13], 1.4, "paint")), rod(13, 14, 13, 1.1, "steel", KNURL),
          ...both((s) => cyl([s * 4, 14, 13], [s * 11, 14, 13], 1.7, "vinyl")),
        ],
        0, 74 + pull * 84, [0, 29, 13]
      ),
    ];
  },
  /* the 45 degree one; the hip pads slide down a notch and back, a plate on the floor hops */
  backext: (w, unit, t, a) => {
    const k = -raised(a) * 8;
    return [
      ...falls([
        ...feet(11, -32, 22), foot(11, -30.6), foot(11, 20.6), cyl([0, 5, -26], [0, 37, 13], 1.7, "paint"), post(0, 10, 34), post(0, -26, 6),
        rod(9, 17, -20, 3, "vinyl"), cyl([0, 9, -21], [0, 17, -20], 1.2, "paint"), ...pad([4, -33], [10, -27], 9, "paint"),
        ...shift(
          both((s) => [
            ...shift(pad([31, 3.5], [39, 13.5], 4.6), s * 5.6, 0, 0), cyl([s * 10, 29, 14], [s * 10, 40, 21], 1, "steel", KNURL),
            cyl([s * 10, 29, 14], [0, 29, 6], 1, "paint"),
          ]),
          0, k * 0.63, k * 0.78
        ),
      ], t),
      ...flat(w, unit, 0, 0, 34, t, a),
    ];
  },
  /* a slim deck with a gap; the belt hangs on a plate lever that runs through it */
  beltsquat: (w, unit, t, a) => {
    const down = dipped(a);
    const lean = 17 - down * 16.4;
    const [y, z] = [9 + Math.sin((lean * Math.PI) / 180) * 37, -33 + Math.cos((lean * Math.PI) / 180) * 37];
    /* high at the back, dipping to the chain in front */
    const loop = ring(16, (q) => [Math.cos(q) * 9, y + 19 - Math.sin(q) * 3.4, z - 4 + Math.sin(q) * 7], 1.1, "vinyl");
    return [
      ...feet(16, -36, 14), foot(16, -34.6), foot(16, 12.6), post(-3.4, -33, 12), post(3.4, -33, 12), rod(5, 9, -33, 1.6, "steel"),
      ...both((s) => [
        box(s * 9.5 - 6, 7, -12, s * 9.5 + 6, 9, 14, "vinyl"), box(s * 9.5 - 6, 2.5, -11, s * 9.5 + 6, 7, -8, "paint"),
        box(s * 9.5 - 6, 2.5, 9, s * 9.5 + 6, 7, 12, "paint"),
        post(s * 16, -20, 56), cyl([s * 16, 52, -20], [s * 16, 52, -7], 1.3, "steel", KNURL),
      ]),
      box(-16, 53.5, -21.3, 16, 56, -18.7, "paint"),
      ...turned([cyl([0, 9, -33], [0, 9, 24], 1.7, "paint"), ...pegs(w, unit, 4, 9, 21, t)], 0, lean, [0, 9, -33]),
      cyl([0, y, z], [0, y + 9, z], 0.75, "steel", CHAIN), ...ring(8, (q) => [Math.cos(q) * 1.7, y + 10 + Math.sin(q) * 1.7, z], 0.6, "steel"),
      ...both((s) => cyl([s * 1, y + 11, z], [s * 6.4, y + 17, z + 1], 0.7, "steel", CHAIN)),
      ...[0, 2, 4].flatMap((h) => shift(loop, 0, h, 0)),
    ];
  },
  flatbench: (w, unit, t, a) => [
    ...falls(shift([
      box(-6, 14.5, -24, 6, 18, 24, "vinyl"), box(-1.5, 12, -22, 1.5, 14.5, 22, "paint"), post(0, -18, 12), post(0, 18, 12), foot(10, -18),
      foot(10, 18),
    ], 0, w > 0 ? 0 : hop(a) * 7, 0), t),
    ...flat(w, unit, -19, 0, 4, t, a),
  ],
  /* a loop on the floor; a tap picks one end up and stretches it */
  band: (w, unit, t, a) => {
    const k = raised(a) + 0.35 * sway(clamp01((a - 0.55) / 0.45), 2) + 0.4 * sway(clamp01((t - 0.4) / 0.6), 2);
    const at = (q) => {
      const s = Math.sin(q);
      const z = Math.sign(s) * Math.abs(s) ** 0.4 * 17;
      return [Math.cos(q) * (5 - k * 1.8) + Math.sin(z / 7) * 2.4 * (1 - k), (0.5 + z / 34) ** 2 * Math.max(0, k) * 17, z + k * (z + 17) * 0.24];
    };
    return falls([0.6, 1.5, 2.4, 3.3].flatMap((y) => shift(ring(22, at, 0.6, "vinyl"), 0, y, 0)), t);
  },
  /* rings on two straps; they land swinging and a tap pulls them */
  straps: (w, unit, t, a) => [
    ...both((s) => [post(s * 24, 0, 90), box(s * 24 - 1.3, 0, -14, s * 24 + 1.3, 2.5, 14, "paint")]), box(-24, 87, -1.3, 24, 90, 1.3, "paint"),
    ...turned(
      both((s) => [
        ...[-0.7, 0.7].map((x) => cyl([s * 10 + x, 38, 0], [s * 10 + x, 88, 0], 0.6, "vinyl")),
        cyl([s * 10 - 1.7, 59, 0], [s * 10 + 1.7, 59, 0], 1.4, "steel"),
        ...ring(16, (q) => [s * 10 + Math.cos(q) * 5, 33 + Math.sin(q) * 5, 0], 0.95, "steel"),
      ]),
      0, 14 * sway(t, 2) + along(a, [[0, 0], [0.26, 20], [0.4, 20], [0.55, 0], [1, 0]]) - 9 * sway(clamp01((a - 0.5) / 0.5), 1.5), [0, 88, 0]
    ),
  ],
  /* a tap shoves it forward and drags it home */
  sled: (w, unit, t, a) => shift([
    ...both((s) => [
      box(s * 12 - 2, 0, -22, s * 12 + 2, 3.5, 22, "steel"), cyl([s * 12, 2, 21], [s * 12, 7, 27], 1.9, "steel"),
      cyl([s * 12, 3, -16], [s * 12, 44, -20], 1.5, "paint"),
      cyl([s * 12, 38, -19.4], [s * 12, 44.6, -20], 1.9, "vinyl"),
    ]),
    box(-12, 3.5, -4, 12, 5.5, 16, "paint"), box(-12, 3.5, -18, 12, 5.5, -14, "paint"), rod(12, 20, -17.7, 1.2, "paint"),
    cyl([0, 5, 6], [0, Math.max(26, 8 + widthOf(plateSizes(w * 2, unit, 0))), 6], 1.05, "steel"),
    ...threaded(plateSizes(w * 2, unit, 0), [0, 5.5, 6], [0, 1, 0], t),
  ], 0, 0, along(a, [[0, 0], [0.12, -2], [0.45, 13], [0.58, 13], [1, 0]])),
  /* it rolls as it hops, so the seams turn */
  exball: (w, unit, t, a) => {
    const seams = [-8, -4, 0, 4, 8].map((z) => cyl([0, 13, z - 0.35], [0, 13, z + 0.35], Math.sqrt(169 - z * z) + 0.14, "dark"));
    const z = along(a, [[0, 0], [0.45, 8], [1, 0]]);
    return falls(shift(turned([ball([0, 13, 0], 13, "vinyl"), ...seams], 0, 38 - (z / 13) * (180 / Math.PI), [0, 13, 0]), 0, hop(a) * 9 + 0.15, z), t);
  },
  /* a sloped board, feet under the rollers at the high end; a tap tips the board up a notch */
  situp: (w, unit, t, a) => [
    ...falls([
      ...turned([...pad([13, -28], [30, 18], 7), cyl([0, 11, -26], [0, 27, 18], 1.4, "paint")], 0, -raised(a) * 9, [0, 28, 18]),
      post(0, 18, 28), foot(12, 17.6), post(0, -22, 12), foot(12, -22.6), beam(-22, 18), cyl([0, 28, 18], [0, 40, 24], 1.3, "paint"),
      rod(9, 39, 24, 3, "vinyl"), rod(9, 24, 28, 3, "vinyl"), cyl([0, 26, 18], [0, 24, 28], 1.3, "paint"),
    ], t),
    ...flat(w, unit, -19, 0, 0, t, a),
  ],
  /* round hip pads on rails and a foot plate; a tap slides the pads */
  ghd: (w, unit, t, a) => [
    ...falls([
      ...feet(14, -36, 28), foot(14, -34.6), foot(14, 26.6),
      ...both((s) => [post(s * 14, 14, 34), post(s * 14, -26, 46), box(s * 14 - 1.3, 32, -28, s * 14 + 1.3, 34.5, 20, "paint")]),
      ...shift([
        ...both((s) => [
          cyl([s * 1.2, 41, 6], [s * 12, 41, 6], 6.6, "vinyl"), cyl([s * 1.2, 40, 13], [s * 12, 40, 13], 4.6, "vinyl"),
          box(s * 14 - 1.7, 34, 5, s * 14 + 1.7, 39.5, 13, "paint"),
        ]),
        rod(14, 38, 9, 1.4, "paint"),
      ], 0, 0, -raised(a) * 9),
      box(-12, 32, -36, 12, 52, -34, "steel"), box(-14, 40, -36, 14, 42.5, -25, "paint"), rod(10, 47, -24, 2.7, "vinyl"),
      rod(10, 37, -24, 2.7, "vinyl"),
      cyl([0, 36, -24], [0, 48, -24], 1.2, "steel"),
    ], t),
    ...flat(w, unit, 0, 0, 38, t, a),
  ],
  /* the rack from its inner side, so the yoke and the handles that go over the shoulders point at you */
  safetybar: (w, unit, t, a) => {
    const ps = plateSizes(w, unit, unit === "kg" ? 30 : 65);
    const [up, out] = racked(a, 7, 21);
    const y = 52.6 + up;
    const z = -15.6 - out;
    return [
      box(-21.3, 75.5, -13.2, 21.3, 78, -10.8, "paint"), box(-21.3, 75.5, 8.7, 21.3, 78, 11, "paint"),
      ...both((s) => [
        post(s * 20, -12, 78), post(s * 20, 10, 78), box(s * 20 - 1.3, 75.5, -12, s * 20 + 1.3, 78, 10, "paint"),
        box(s * 20 - 1.3, 0, -12, s * 20 + 1.3, 2.5, 10, "paint"),
        box(s * 20 - 1.3, 50, -18, s * 20 + 1.3, 51.5, -13, "steel"),
        ...line([[0, y + 3, z], [s * 11, y + 3, z], [s * 15, y, z], [s * 26, y, z]], 1, "steel"),
        cyl([s * 25.4, y, z], [s * 26.8, y, z], 1.7, "steel"), cyl([s * 26.6, y, z], [s * Math.max(43, 30 + widthOf(ps)), y, z], 1.02, "steel"),
        ...sidePlates(ps, s, 27, y, z, t), cyl([s * 5, y + 3, z], [s * 5, y + 1, z + 12], 2.3, "vinyl"),
        cyl([s * 5, y + 1, z + 12], [s * 5, y - 1.5, z + 19], 1.2, "steel", KNURL),
      ]),
      rod(9, y + 3, z, 3, "vinyl"),
    ];
  },
  /* it rolls out and back */
  abwheel: (w, unit, t, a) => falls(shift([
    cyl([-2.1, 4, 0], [-0.7, 4, 0], 4, "iron", { plate: "5" }), cyl([0.7, 4, 0], [2.1, 4, 0], 4, "iron", { plate: "5" }), rod(1, 4, 0, 2.6, "steel"),
    rod(8, 4, 0, 0.5, "steel"),
    ...both((s) => [
      cyl([s * 3, 4, 0], [s * 8.4, 4, 0], 0.95, "paint"), cyl([s * 2.6, 4, 0], [s * 3.1, 4, 0], 1.35, "steel"),
      cyl([s * 8.3, 4, 0], [s * 8.8, 4, 0], 1.3, "steel"),
    ]),
  ], 0, 0, along(a, [[0, 0], [0.42, 9], [0.52, 9], [1, 0]])), t),
  farmers: (w, unit, t, a) => {
    const ps = plateSizes(w * 2, unit, 0);
    const y = (ps.length ? PR[ps[0]] : 1.4) + heaved(a) * 12;
    const end = Math.max(32, 23 + widthOf(ps));
    return [-11, 11].flatMap((x) => [
      cyl([x, y, -end], [x, y, end], 1.3, "steel"), ...line([[x, y, -9], [x, y + 13, -9], [x, y + 13, 9], [x, y, 9]], 1.1, "paint"),
      cyl([x, y + 13, -6], [x, y + 13, 6], 1.4, "steel", KNURL),
      ...both((s) => [cyl([x, y, s * 19], [x, y, s * 20.4], 1.9, "steel"), ...threaded(ps, [x, y, s * 20.6], [0, 0, s], t)]),
    ]);
  },
  /* the arms turn on two big cams at the shoulders and go out to the sides */
  latraise: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-28, 62, w, unit, pull * 9), ...seatOn(17, -7, 11, -28), ...backrest([24, -9], [47, -12]), rod(11, 47.5, -14, 1.6, "paint"),
      ...both((s) => [
        cyl([s * 11, 47.5, -15], [s * 11, 47.5, -12], 5.2, "steel", { plate: "0" }),
        ...turned(
          [
            cyl([s * 11, 47.5, -10], [s * 11, 47.5, -13], 2, "paint"), cyl([s * 11, 47.5, -10.5], [s * 11, 32, -10.5], 1.6, "paint"),
            cyl([s * 11, 33, -11], [s * 11, 33, 7], 1.1, "steel"), cyl([s * 11, 33, -7], [s * 11, 33, 4], 3.4, "vinyl"),
            cyl([s * 11, 29, 7.4], [s * 11, 37, 7.4], 1.1, "steel", KNURL),
          ],
          2, s * (24 + pull * 64), [s * 11, 47.5, -10]
        ),
      ]),
    ];
  },
  /* the frame over the shoulders folds forward at the hips */
  abcrunch: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-30, 66, w, unit, pull * 9), beam(-30, 26), foot(10, 24.6), post(0, 0, 17), box(-7, 17, -8, 7, 20, 10, "vinyl"),
      ...backrest([24, -9], [42, -11], 6),
      rod(12, 28, -13, 1.7, "steel"), both((s) => cyl([s * 11, 28, -14], [s * 11, 28, -11], 3, "steel")),
      ...turned(
        [
          ...both((s) => [
            ...line([[s * 11, 28, -13], [s * 11, 61, -13], [s * 11, 61, -2]], 1.5, "paint"), cyl([s * 11, 50, -13], [s * 11, 47, 6], 1.3, "paint"),
            cyl([s * 11, 61, -2], [s * 6, 61, 1], 1.1, "steel", KNURL), cyl([s * 6, 61, 1], [s * 6, 54, 5], 1.1, "steel", KNURL),
          ]),
          rod(11, 61, -13, 1.5, "paint"), rod(11, 47, 6, 1, "steel"), rod(9, 47, 6, 3.3, "vinyl"),
        ],
        0, -pull * 36, [0, 28, -13]
      ),
      cyl([0, 2, 20], [0, 12, 23], 1.3, "paint"), rod(9, 12, 23, 2.8, "vinyl"),
    ].flat();
  },
  /* you stand facing the stack; one foot pushes the plate back */
  kickback: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-34, 64, w, unit, pull * 9), beam(-34, 30), box(-13, 0, 0, 4, 5, 24, "vinyl"), foot(13, 28.6), post(0, -12, 44),
      ...pad([38, -8], [50, -14], 8),
      ...both((s) => cyl([s * 10, 44, -15], [s * 10, 51, -6], 1.1, "steel", KNURL)), rod(10, 44, -15, 1.1, "paint"),
      cyl([0, 35, -10], [15, 35, -10], 1.5, "paint"), cyl([11, 35, -10], [15.6, 35, -10], 3, "steel"),
      ...turned(
        [
          cyl([14, 35, -10], [14, 6, -10], 1.5, "paint"), cyl([14.5, 6, -10], [5, 6, -10], 1.1, "steel"),
          ...shift(pad([3.6, -9.5], [13, -9.5], 4.4, "steel"), 9, 0, 0),
        ],
        0, 20 + pull * 48, [0, 35, -10]
      ),
    ];
  },
  /* one leg at a time, standing: the roller comes up behind the knee */
  standcurl: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-28, 64, w, unit, pull * 9), beam(-28, 20), box(-13, 0, -8, 2, 5, 14, "vinyl"), foot(13, 19.5), post(0, -11, 48),
      ...pad([26, -8], [40, -8], 9), ...pad([43, -9], [52, -13], 8), ...both((s) => cyl([s * 11, 49, -14], [s * 11, 51, -2], 1.1, "steel", KNURL)),
      rod(11, 49, -14, 1.1, "steel"),
      cyl([0, 24, -9], [13, 24, -2], 1.6, "paint"), cyl([11, 24, -2], [15.4, 24, -2], 3, "steel"),
      ...turned(
        [
          cyl([13.4, 24, -2], [13.4, 7.5, -2], 1.5, "paint"), cyl([13.4, 7.5, -2], [3, 7.5, -2], 1, "steel"),
          cyl([3.4, 7.5, -2], [12, 7.5, -2], 2.9, "vinyl"),
        ],
        0, 36 + pull * 76, [0, 24, -2]
      ),
    ];
  },
  /* the carriage hangs on a long arm from the axle at the back and swings down */
  pendulum: (w, unit, t, a) => [
    ...feet(14, -52, 36), foot(14, -50.6), foot(14, 34.6), rod(15, 62, -34, 2, "steel"),
    ...both((s) => [post(s * 14, -34, 64), cyl([s * 14, 58, -34], [s * 14, 2, -51], 1.3, "paint")]), box(-14, 30, -35.3, 14, 32.5, -32.7, "paint"),
    ...pad([5, 14], [17, 32], 13, "paint"), post(-10, 32, 17), post(10, 32, 17),
    ...turned(
      [
        ...both((s) => [
          cyl([s * 8, 62, -34], [s * 8, 50, -3], 1.6, "paint"), cyl([s * 8, 62, -34], [s * 8, 69, -48], 1.6, "paint"),
          cyl([s * 4, 63, 6], [s * 11, 63, 6], 2.9, "vinyl"), cyl([s * 7, 64, -6], [s * 7, 64, 5], 1.1, "paint"),
          cyl([s * 11, 58, -4], [s * 11, 58, 7], 1, "steel", KNURL), cyl([s * 6, 58, -5], [s * 11, 58, -4], 1, "steel"),
        ]),
        ...pad([34, 5], [64, -5], 7), rod(9, 69, -48, 3.6, "steel"), rod(9, 50, -3, 1.4, "paint"), ...pegs(w, unit, 11, 54, -11, t),
      ],
      0, -dipped(a) * 34, [0, 62, -34]
    ),
  ],
  /* two long arms from the back, the handles by your sides */
  shrug: (w, unit, t, a) => [
    ...feet(20, -30, 26), foot(20, -28.6), post(-20, -26, 26), post(20, -26, 26), rod(21, 25, -26, 1.6, "steel"), box(-10, 0, -8, 10, 2, 16, "vinyl"),
    beam(-28, -8),
    ...both((s) => post(s * 18, 14, 21)),
    ...turned(
      [
        ...both((s) => [
          cyl([s * 17, 25, -26], [s * 17, 22, 26], 1.6, "paint"), cyl([s * 17, 23, 4], [s * 12, 27, 4], 1.1, "steel"),
          cyl([s * 12, 27, -3], [s * 12, 27, 11], 1.15, "steel", KNURL),
        ]),
        ...pegs(w, unit, 19, 22, 23, t),
      ],
      0, heaved(a) * 13, [0, 25, -26]
    ),
  ],
  /* you lie on top and the legs swing the plates out behind */
  reversehyper: (w, unit, t, a) => [
    ...feet(15, -28, 24),
    foot(15, -26.6),
    ...both((s) => [
      post(s * 15, -20, 44), post(s * 15, -3, 44), box(s * 15 - 1.3, 41, -21, s * 15 + 1.3, 44, 9, "paint"),
    ]),
    box(-16.3, 43, -24, 16.3, 45, 12, "paint"), box(-11, 45, -24, 11, 49, 14, "vinyl"),
    ...both((s) => cyl([s * 13, 45, -22], [s * 13, 45, -32], 1, "steel", KNURL)),
    rod(16, 41, 7, 1.7, "steel"),
    ...turned(
      [...both((s) => cyl([s * 5, 41, 7], [s * 5, 11, 7], 1.4, "paint")), rod(7, 10, 7, 2.9, "vinyl"), ...pegs(w, unit, 7, 20, 7, t)],
      0,
      12 + 8 * sway(clamp01((t - 0.3) / 0.7), 1.5) + 62 * along(a, [[0, 0], [0.34, 1], [0.48, 1], [0.72, 0], [1, 0]]) - 12 * sway(clamp01((a - 0.7) / 0.3), 1),
      [0, 41, 7],
    ),
  ],
  /* the bar comes from over the head down to the lap */
  pullover: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-30, 66, w, unit, pull * 9), ...seatOn(19, -7, 11, -30), ...backrest([26, -9], [50, -13]),
      ...both((s) => [
        box(s * 12.2 - 3.5, 44.5, -31.3, s * 12.2 + 3.5, 47.5, -28.7, "paint"), box(s * 14.5 - 1.5, 44.5, -29, s * 14.5 + 1.5, 47.5, -8, "paint"),
        cyl([s * 13, 46, -8], [s * 18, 46, -8], 4, "steel"),
        ...turned([
          cyl([s * 16, 46, -8], [s * 16, 76, -8], 1.5, "paint"), ...shift(pad([54, -5.5], [66, -5.5], 3.2), s * 12, 0, 0),
          cyl([s * 16, 60, -8], [s * 10, 60, -7], 1, "steel"),
        ], 0, 4 - pull * 100, [0, 46, -8]),
      ]),
      ...turned([rod(16, 76, -8, 1.2, "steel", KNURL)], 0, 4 - pull * 100, [0, 46, -8]),
    ];
  },
  /* a bent neck over a low stack; the cable drops straight off the big wheel to a short bar */
  hicable: (w, unit, t, a) => {
    const pull = pulled(t, a);
    const y = 55 - pull * 17;
    const z = 5.4;
    return [
      ...stackFrame(-24, 74, w, unit, pull * 17), beam(-24, 22), foot(22, 13), cyl([0, 51 + pull * 17, -24], [0, 73, -24], 0.4, "steel"),
      ...line([[0, 73, -24], [0, 88, -18], [0, 93, 0]], 2, "paint"),
      box(-2.4, 87, -2, 2.4, 93, 2, "paint"), cyl([-1.2, 86, 0], [1.2, 86, 0], 5.4, "steel", { plate: "0" }),
      cyl([0, 86, z], [0, y + 4, z], 0.55, "steel"), cyl([0, y + 4, z], [0, y, z], 1, "steel"),
      rod(14, y, z, 1.2, "steel", KNURL), rod(1.8, y, z, 2, "paint"), ...both((s) => cyl([s * 6, y, z], [s * 13, y, z], 1.8, "vinyl")),
    ];
  },
  /* the handles start by the ribs and push down past the hips */
  dipmachine: (w, unit, t, a) => {
    const pull = pulled(t, a);
    return [
      ...stackFrame(-28, 62, w, unit, pull * 10), ...seatOn(17, -5, 12, -28), ...backrest([23, -8], [46, -12]),
      cyl([0, 2, 17], [0, 27, 15], 1.3, "paint"), rod(8, 27, 14, 2.8, "vinyl"), rod(15, 18, -25, 1.8, "steel"),
      box(-16, 0, -26.3, 16, 2.5, -23.7, "paint"),
      ...both((s) => [
        post(s * 15, -25, 19),
        ...turned(
          [
            ...line([[s * 14, 18, -25], [s * 14, 40, -12], [s * 14, 40, 9]], 1.7, "paint"), cyl([s * 14, 40, 8], [s * 14, 33, 8], 1.2, "paint"),
            cyl([s * 14, 33, 9.4], [s * 14, 33, -5], 1.4, "steel", KNURL),
          ],
          0, -pull * 28, [0, 18, -25]
        ),
      ]),
    ];
  },
  /* the seat turns on a big dial while the shoulders stay put */
  rotary: (w, unit, t, a) => {
    const turn = 38 - pulled(t, a) * 76;
    return [
      ...stackFrame(-34, 66, w, unit, Math.sin(clamp01(pulled(t, a)) * Math.PI * 0.5) * 9), beam(-34, 20), foot(11, 18.6),
      cyl([0, 2, 0], [0, 6, 0], 5, "steel"), cyl([0, 6, 0], [0, 8, 0], 14, "paint"),
      box(-1.5, 61, -34, 1.5, 64, -8, "paint"), rod(12, 62.5, -8, 1.6, "paint"),
      ...both((s) => [cyl([s * 12, 62.5, -8], [s * 12, 38, -8], 1.3, "paint"), cyl([s * 12, 40, -8], [s * 12, 56, -8], 3, "vinyl")]),
      ...turned(
        [
          cyl([0, 8, 0], [0, 17, 0], 1.8, "steel"), cyl([0, 17, 0], [0, 20, 0], 8, "vinyl"),
          ...both((s) => [cyl([s * 5, 8, 9], [s * 5, 25, 11], 1.1, "paint"), cyl([s * 5, 20, 11], [s * 5, 28, 11], 2.8, "vinyl")]),
          cyl([0, 9, 0], [0, 9, -12], 1.2, "steel"), cyl([0, 9, -11], [0, 24, -10], 1.2, "steel"), ...pad([23, -8.5], [35, -9.5], 5.5),
        ],
        1, turn, [0, 0, 0]
      ),
    ];
  },
};

/* A bent curl bar, its middle at [y, z]. */
function ezBar(w, unit, y, z, t) {
  const ps = plateSizes(w, unit, unit === "kg" ? 10 : 25);
  const end = Math.max(27, 18 + widthOf(ps) + 2);
  return both((s) => [
    ...line([[0, y, z], [s * 2.4, y, z], [s * 5.8, y + 1.7, z + 1.7], [s * 9.4, y - 0.8, z - 0.8], [s * 12, y, z], [s * 17, y, z]], 0.72, "steel", KNURL),
    cyl([s * 16.4, y, z], [s * 17.6, y, z], 1.7, "steel"), cyl([s * 17.4, y, z], [s * end, y, z], 1.02, "steel"), ...sidePlates(ps, s, 18, y, z, t),
  ]);
}

/* STAND and ICON_CAMS in gear.js, for these kinds. */
export const STAND_MORE = {
  mat: [0.62, -52], kettlebell: [1.5, -28], dips: [0.62, -34], ezbar: [0.95, -24], preacher: [0.62, -40], hipthrust: [0.62, -36, -4],
  thrustmachine: [0.56, -46], pecdeck: [0.52, -16, -4], seatedcurl: [0.56, -52, -5], seatedcalf: [0.72, -54], csrow: [0.5, -62, -6],
  landmine: [0.6, -58], trapbar: [0.62, -30], hips: [0.56, -18, -4], assisted: [0.42, -32], armmachine: [0.56, -48, -6], backext: [0.66, -58, -2],
  beltsquat: [0.6, -40, -6], flatbench: [0.8, -50], band: [1.2, -50], straps: [0.45, -22], sled: [0.62, -46], exball: [0.85, -30], situp: [0.7, -58],
  ghd: [0.58, -50, -3], safetybar: [0.5, -20], abwheel: [1.9, -32], farmers: [0.62, -58], latraise: [0.56, -24, -6], abcrunch: [0.54, -50, -4],
  kickback: [0.54, 48, -2], standcurl: [0.54, 56, -4], pendulum: [0.48, -58, -8], shrug: [0.6, -40], reversehyper: [0.58, -48],
  pullover: [0.52, -46, -6],
  hicable: [0.44, -52, -2], dipmachine: [0.56, -40, -6], rotary: [0.54, -24, -8],
};

const TALL = { yaw: -42, pitch: 10, d: 250, at: [0, 33, -4], f: 3.6 };
export const ICON_CAMS_MORE = {
  mat: { yaw: -52, pitch: 20, d: 180, at: [0, 3, 0], f: 3.7 },
  kettlebell: { yaw: -28, pitch: 12, d: 60, at: [0, 6.8, 0], f: 4.2 },
  dips: { yaw: -34, pitch: 11, d: 220, at: [0, 29, 0], f: 3.9 },
  ezbar: { yaw: -16, pitch: 30, d: 120, at: [0, 5, 0], f: 3.9 },
  preacher: { yaw: -40, pitch: 14, d: 180, at: [0, 20, -2], f: 3.7 },
  hipthrust: { yaw: -36, pitch: 15, d: 180, at: [0, 9, -6], f: 3.4 },
  thrustmachine: { yaw: -46, pitch: 14, d: 200, at: [0, 15, 2], f: 3.6 },
  pecdeck: { yaw: -13, pitch: 9, d: 250, at: [0, 36, -4], f: 3.6 },
  seatedcurl: { yaw: -52, pitch: 11, d: 230, at: [0, 30, -4], f: 3.6 },
  seatedcalf: { yaw: -54, pitch: 14, d: 160, at: [0, 16, 0], f: 3.7 },
  csrow: { yaw: -62, pitch: 10, d: 250, at: [0, 35, -6], f: 3.5 },
  landmine: { yaw: -58, pitch: 13, d: 180, at: [0, 8, 0], f: 3.5 },
  trapbar: { yaw: -30, pitch: 26, d: 180, at: [0, 7, 0], f: 3.6 },
  hips: { yaw: -16, pitch: 17, d: 220, at: [0, 29, -2], f: 3.6 },
  assisted: { yaw: -32, pitch: 7, d: 290, at: [0, 45, -4], f: 3.6 },
  armmachine: { yaw: -48, pitch: 12, d: 230, at: [0, 30, -4], f: 3.6 },
  backext: { yaw: -58, pitch: 12, d: 180, at: [0, 20, -2], f: 3.7 },
  beltsquat: { yaw: -64, pitch: 13, d: 200, at: [0, 24, -4], f: 3.6 },
  flatbench: { yaw: -50, pitch: 14, d: 150, at: [0, 9, 0], f: 3.9 },
  band: { yaw: -50, pitch: 32, d: 100, at: [0, 0, 0], f: 4 },
  straps: { yaw: -22, pitch: 5, d: 270, at: [0, 45, 0], f: 3.4 },
  sled: { yaw: -46, pitch: 13, d: 190, at: [0, 20, 0], f: 3.7 },
  exball: { yaw: -30, pitch: 10, d: 120, at: [0, 13, 0], f: 4.4 },
  situp: { yaw: -58, pitch: 10, d: 180, at: [0, 20, 0], f: 3.7 },
  ghd: { yaw: -50, pitch: 11, d: 210, at: [0, 25, -3], f: 3.7 },
  safetybar: { yaw: -20, pitch: 9, d: 260, at: [0, 38, 0], f: 3.7 },
  abwheel: { yaw: -32, pitch: 16, d: 60, at: [0, 4, 0], f: 4.6 },
  farmers: { yaw: -62, pitch: 20, d: 180, at: [0, 8, 0], f: 3.6 },
  latraise: { ...TALL, yaw: -24, at: [0, 31, -6], f: 3.8 },
  abcrunch: { ...TALL, yaw: -50, at: [0, 32, -4] },
  kickback: { ...TALL, yaw: 48, at: [0, 31, -2] },
  standcurl: { ...TALL, yaw: 58, at: [0, 31, -4] },
  pendulum: { yaw: -58, pitch: 10, d: 250, at: [0, 32, -8], f: 3.5 },
  shrug: { yaw: -40, pitch: 16, d: 200, at: [0, 13, -2], f: 3.4 },
  reversehyper: { yaw: -48, pitch: 9, d: 200, at: [0, 25, 0], f: 3.7 },
  pullover: { ...TALL, yaw: -46, at: [0, 37, -5], f: 3.4 },
  hicable: { yaw: -54, pitch: 9, d: 270, at: [0, 45, -3], f: 3.5 },
  dipmachine: { ...TALL, at: [0, 30, -6], f: 3.8 },
  rotary: { ...TALL, yaw: -24, at: [0, 32, -8], f: 3.8 },
};
