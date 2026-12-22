/* The login screen's easter egg: throw the crown up hard enough and it goes to the moon.
 * Kept pure: is this throw a moonshot, where the crown is on its way, and its way home by jetpack
 * once the moon is broken through. */

/** Upward speed that leaves the ground, css px / s. A lob is about 1000, a real flick 2500 and up. */
export const ESCAPE = 1900;
export const FLIGHT_MS = 640;

/** Mostly up, and fast. */
export function isMoonshot(vx, vy) {
  return vy <= -ESCAPE && Math.abs(vx) < -vy * 1.3;
}

/**
 * The crown `t` (0..1) of the way: it leaves the way it was thrown, bends to the
 * moon and shrinks with distance. `from` { x, y, vx, vy }, `to` { x, y, scale, w,
 * through }. `through`: the moon (`w` wide) is in two, so it lines up with the gap
 * and does not slow down for it.
 */
export function moonshotAt(from, to, t) {
  const u = 1 - (1 - Math.min(1, Math.max(0, t))) ** (to.through ? 1.1 : 1.7);
  const lead = 0.09; // seconds of the throw it keeps
  const cx = to.through ? to.x - to.w * 1.2 : from.x + from.vx * lead;
  const cy = to.through ? to.y + to.w * 1.2 : Math.max(from.y + from.vy * lead, 24); // never off the top: the flight is the fun part
  const a = (1 - u) ** 2;
  const b = 2 * u * (1 - u);
  const c = u * u;
  return {
    x: a * from.x + b * cx + c * to.x,
    y: a * from.y + b * cy + c * to.y,
    scale: 1 + (to.scale - 1) * u,
  };
}

/** The way home, in ms: out of the far side of the gap, once around the moon, across the sky, down onto the board. */
export const JET_MS = 4200;

/* Around the moon: [time, x, y, scale]. x and y are in moon radii from its middle, scale in shares of the size it went through at. */
const ORBIT = [
  [0.07, 1.15, -1.1, 0.95],
  [0.16, 1.95, 0.25, 1.1],
  [0.26, 0.75, 1.75, 1.5],
  [0.36, -1.15, 1.45, 1.9],
  [0.45, -1.95, 0.1, 2],
];
/* Then home: x in shares of the screen, y from the top (0) to the board (1), scale in shares of full size. */
const HOME = [
  [0.56, 0.32, 0.12, 0.5],
  [0.67, 0.14, 0.42, 0.66],
  [0.78, 0.32, 0.52, 0.86],
  [0.89, 0.5, 0.6, 1],
];
const EDGE = 20; // css px the crown's middle keeps from the top of the screen

/**
 * The crown `t` (0..1) of the way back. `moon` { x, y, w, scale } is where it
 * went through, `home` { x, y } its place on the board, `w` the screen's width. `tilt` (radians) leans into the turn; `lit` is whether the pack burns.
 */
export function jetHomeAt(moon, home, w, t) {
  const r = moon.w / 2;
  const stops = [
    [0, moon.x, moon.y, moon.scale],
    ...ORBIT.map(([at, x, y, scale]) => [at, Math.min(w - 12, moon.x + x * r), moon.y + y * r, scale * moon.scale]),
    ...HOME.map(([at, x, y, scale]) => [at, x * w, y * home.y, scale]),
    [1, home.x, home.y, 1],
  ];
  const k = Math.min(1, Math.max(0, t));
  let i = 1;
  while (i < stops.length - 1 && k > stops[i][0]) i += 1;
  const [a, b] = [stops[i - 1], stops[i]];
  const span = b[0] - a[0];
  const u = (k - a[0]) / span;
  /* A smooth line through the stops, whatever their spacing. It comes to rest at the last one. */
  const slope = (j, c) => {
    if (j === 0) return (stops[1][c] - stops[0][c]) / stops[1][0];
    if (j === stops.length - 1) return 0;
    return (stops[j + 1][c] - stops[j - 1][c]) / (stops[j + 1][0] - stops[j - 1][0]);
  };
  const at = (c) => {
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * span * slope(i - 1, c) + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * span * slope(i, c)
    );
  };
  const vx = slope(i - 1, 1) * (1 - u) + slope(i, 1) * u;
  return {
    x: at(1),
    y: Math.max(Math.min(EDGE, home.y), at(2)),
    scale: Math.max(0.05, at(3)),
    tilt: Math.max(-0.45, Math.min(0.45, (vx / w) * 0.14)) * Math.min(1, (1 - k) * 6),
    lit: k > 0.03 && k < 0.985,
  };
}
