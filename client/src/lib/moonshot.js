/* The login screen's easter egg: throw the crown up hard enough and it goes to the moon.
 * The two decisions, kept pure: is this throw a moonshot, and where the crown is on its way. */

/** Upward speed that leaves the ground, css px / s. A lob is about 1000, a real flick 2500 and up. */
export const ESCAPE = 1900;
export const FLIGHT_MS = 640;

/** Mostly up, and fast. */
export function isMoonshot(vx, vy) {
  return vy <= -ESCAPE && Math.abs(vx) < -vy * 1.3;
}

/**
 * The crown `t` (0..1) of the way: it leaves the way it was thrown, bends to the
 * moon and shrinks with distance. `from` { x, y, vx, vy }, `to` { x, y, scale }.
 */
export function moonshotAt(from, to, t) {
  const u = 1 - (1 - Math.min(1, Math.max(0, t))) ** 1.7;
  const lead = 0.09; // seconds of the throw it keeps
  const cx = from.x + from.vx * lead;
  const cy = Math.max(from.y + from.vy * lead, 24); // never off the top: the flight is the fun part
  const a = (1 - u) ** 2;
  const b = 2 * u * (1 - u);
  const c = u * u;
  return {
    x: a * from.x + b * cx + c * to.x,
    y: a * from.y + b * cy + c * to.y,
    scale: 1 + (to.scale - 1) * u,
  };
}
