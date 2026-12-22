/* The folded rail: eleven rows at the balcony front of the house, a flat cut
 * of light and lettering. The halls themselves are room/halls.js.
 *
 * World units are room pixels; the light is sampled per canvas pixel, so the
 * dither stays fine. */

import { BAY as BAYER, FONT } from "./room/pix.js";

const FLOOR = 150;
const TRUSS = 22;
const TOP = 54; // the world row at the rail's top edge
/* The lamps whose light reaches the rail, by world x: the History, Library and Profile ends of the house. */
const HISTORY_X = 358;
const LIBRARY_X = 462;
const PROFILE_X = 554;

const light = (x, y, tx, ty, half, p) => ({ x, y, half, p, ax: tx - x, ay: ty - y, len: Math.hypot(tx - x, ty - y) });
const LIGHTS = [
  light(HISTORY_X - 14, 62, HISTORY_X + 6, 150, 0.6, 0.3),
  light(LIBRARY_X, 84, LIBRARY_X, 150, 0.7, 0.35),
  light(PROFILE_X, 84, PROFILE_X, 150, 0.7, 0.35),
  ...[HISTORY_X, LIBRARY_X - 8, PROFILE_X].map((x) => light(x, TRUSS + 14, x, 150, 0.13, 0.1)),
];

function field(x, y, lights) {
  let v =
    0.05 +
    0.18 * Math.pow(Math.max(0, Math.min(1, (y - 40) / (FLOOR - 40))), 2) -
    (y > FLOOR ? 0.02 * (y - FLOOR) : 0);
  for (const l of lights) {
    const qx = x - l.x;
    const qy = y - l.y;
    const d = Math.hypot(qx, qy);
    if (d < 1 || d > l.len * 1.3) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (qx * l.ax + qy * l.ay) / (d * l.len))));
    if (ang < l.half) v += l.p * 0.7 * Math.pow(1 - ang / l.half, 1.3) * (1 - 0.35 * (d / l.len));
    v += l.p * 0.5 * Math.max(0, 1 - d / 8);
  }
  return v;
}

/**
 * The folded rail, `w` x `h` room pixels. `face` (REST, SAVED, the live clock)
 * takes it over; `ramp` is the nine colours as css strings.
 */
export function drawRail(g, { ramp, w, h, face, rest }) {
  const cx = HISTORY_X - w / 2;
  const px = (x, y, c, pw = 1, ph = 1) => {
    const X = Math.round(x - cx);
    const Y = Math.round(y - TOP);
    g.fillStyle = c;
    g.fillRect(X, Y, Math.max(1, Math.round(x + pw - cx) - X), Math.max(1, Math.round(y + ph - TOP) - Y));
  };
  const lights = LIGHTS.filter((l) => l.x > cx - 70 && l.x < cx + w + 70);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const v = Math.max(0, Math.min(0.999, field(x + cx, y + TOP, lights))) * (ramp.length - 2);
      const lo = Math.floor(v);
      g.fillStyle = ramp[v - lo > BAYER[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo];
      g.fillRect(x, y, 1, 1);
    }
  }

  // the balcony front
  const x0 = Math.floor(cx) - 2;
  const x1 = Math.ceil(cx + w) + 2;
  px(x0, 55, ramp[4], x1 - x0, 1);
  px(x0, 56, ramp[2], x1 - x0, 7);
  px(x0, 63, ramp[0], x1 - x0, 1);
  for (let x = Math.ceil(x0 / 100) * 100; x < x1; x += 100) px(x, 56, ramp[1], 1, 7);

  if (!face) return;
  px(cx, 56, ramp[2], w, 7);
  const left = Math.round(cx + w / 2 - (face.line.length * 4 - 1) / 2);
  [...face.line].forEach((ch, i) => {
    const gl = FONT[ch];
    if (!gl) return;
    for (let n = 0; n < 15; n += 1) if (gl[n] === "1") px(left + i * 4 + (n % 3), 57 + Math.floor(n / 3), ramp[8]);
  });
  if (rest) {
    px(cx, 63, ramp[3], w, 1);
    px(cx, 63, ramp[7], Math.round(w * (face.bar || 0)), 1);
  }
}
