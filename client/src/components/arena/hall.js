/* The hall: History's stands, the Library rack and the Profile lockers, side by
 * side on one flat floor, plus the balcony cut the folded rail shows. The
 * bowl (Home, Analytics) stands to its left (arenaEngine.js, room/).
 *
 * World units are room pixels. Every coordinate goes through one scale (`zz`),
 * so detail authored in thirds of a pixel resolves only in a closer look; the
 * light is sampled per canvas pixel, so the dither stays fine. */

import { banners, STAND_WEEKS } from "../../lib/arenaBoards.js";
import { BAY as BAYER, CROWN, FONT } from "./room/pix.js";

export const FLOOR = 150;
const TRUSS = 22;

/** Where each place stands: the x of its centre, in tab order. */
export const HALL_PLACES = {
  history: { x: 358 },
  library: { x: 462 },
  profile: { x: 554 },
};
export const HALL_L = 308;
export const HALL_R = 608;
/* Each place's furniture is drawn from its place's centre, so moving a place is one number. */
const STAND_WALL = HALL_PLACES.history.x + 46; // the stands' back wall; the tiers rise toward it
const RACK_X = HALL_PLACES.library.x;
const LOCKER_X = HALL_PLACES.profile.x;
/* Lamp cans under the truss: column, place. */
const CANS = [
  [HALL_PLACES.history.x, "history"],
  [RACK_X - 8, "library"],
  [LOCKER_X, "profile"],
];

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/* The home crowd (History): stands rising toward their back wall. One row per
   week, the front row this week; every workout that week is one fan in that
   row, seated from the platform side. Empty seats are just seats. */
const STAND_TIER = 8;
const STAND_SEAT = 5;
const standReach = (tier) => Math.round(92 - tier * 5.2);

/** `s` is the engine's state, read at every draw. */
export function createHall(s) {
  let g = null;
  let RAMP = [];
  let W = 100;
  let cx = 0;
  let cy = 0;
  let zz = 1;
  const px = (x, y, c, w = 1, h = 1) => {
    const X = Math.round((x - cx) * zz);
    const Y = Math.round((y - cy) * zz);
    g.fillStyle = c;
    g.fillRect(X, Y, Math.max(1, Math.round((x + w - cx) * zz) - X), Math.max(1, Math.round((y + h - cy) * zz) - Y));
  };
  const text = (str, x, y, c, k = 1) => {
    [...str].forEach((ch, i) => {
      const gl = FONT[ch];
      if (!gl) return;
      for (let n = 0; n < 15; n += 1) {
        if (gl[n] === "1") px(x + (i * 4 + (n % 3)) * k, y + Math.floor(n / 3) * k, c, k, k);
      }
    });
  };
  const mid = (str, m, y, c, k = 1) => text(str, Math.round(m - ((str.length * 4 - 1) * k) / 2), y, c, k);
  const crown = (x, y, c) =>
    CROWN.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        if (ch === "#") px(x + rx, y + ry, c);
      })
    );
  const light = (x, y, tx, ty, half, p) => ({ x, y, half, p, ax: tx - x, ay: ty - y, len: Math.hypot(tx - x, ty - y) });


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

  /* The house: roof above row 63 - purlins, truss, lamp cans, upper deck, balcony. */
  function house(at, flashing) {
    const x0 = Math.floor(cx) - 2;
    const x1 = Math.ceil(cx + W / zz) + 2;
    const top = Math.floor(cy) - 2;
    for (let y = TRUSS - 7, gap = 7; y > top; y -= gap, gap = Math.max(3, gap - 1)) {
      px(x0, y, RAMP[2], x1 - x0, 1);
    }
    for (let x = Math.ceil(x0 / 25) * 25; x < x1; x += 25) px(x, top, RAMP[2], 1, TRUSS - top);
    px(x0, TRUSS, RAMP[4], x1 - x0, 1);
    px(x0, TRUSS + 6, RAMP[4], x1 - x0, 1);
    for (let x = x0; x < x1; x += 1) {
      const t = ((x % 10) + 10) % 10;
      px(x, TRUSS + 1 + (t < 5 ? t : 9 - t), RAMP[3]);
    }
    for (const [x, p] of CANS) {
      const on = at(p);
      px(x, TRUSS + 7, RAMP[3], 1, 2);
      px(x - 2, TRUSS + 9, RAMP[4], 5, 4);
      px(x - 1, TRUSS + 13, on ? RAMP[8] : RAMP[5], 3, 1);
    }
    for (let row = 0; row < 4; row += 1) {
      for (let x = Math.ceil(x0 / 2) * 2; x < x1; x += 2) {
        if (((x % 50) + 50) % 50 < 4) continue;
        px(x, 39 + row * 4, flashing && Math.random() < 0.05 ? RAMP[8] : hash(x + 900, row) < 0.25 ? RAMP[4] : RAMP[2]);
      }
    }
    px(x0, 55, RAMP[4], x1 - x0, 1);
    px(x0, 56, RAMP[2], x1 - x0, 7);
    px(x0, 63, RAMP[0], x1 - x0, 1);
    for (let x = Math.ceil(x0 / 100) * 100; x < x1; x += 100) px(x, 56, RAMP[1], 1, 7);
  }

  /* The rack's program board: the running block's weeks, done days bright, the next day mid, the rest dark. Steady. */
  function programBoard(block) {
    mid(block.label, RACK_X + 4.5, 93, RAMP[6]);
    const weeks = Math.max(1, block.cells.length);
    const days = Math.max(1, ...block.cells.map((c) => c.length));
    const sx = Math.min(7, Math.floor(41 / weeks));
    const sy = Math.min(5, Math.max(1, Math.floor(15 / days)));
    const ch = Math.max(1, sy - (sy >= 4 ? 2 : 1));
    const x0 = RACK_X - 17 + Math.round((43 - (weeks * sx - 2)) / 2);
    block.cells.forEach((week, w) =>
      week.forEach((cell, d) => px(x0 + w * sx, 100 + d * sy, RAMP[cell === 2 ? 8 : cell === 1 ? 6 : 3], Math.max(1, sx - 2), ch))
    );
  }


  /** The light, then the house if it is in view. */
  function shell(H, at, flashing) {
    const lights = [
      light(STAND_WALL - 60, 62, STAND_WALL - 40, 150, 0.6, at("history") ? 0.5 : 0.3),
      light(RACK_X, 84, RACK_X, 150, 0.7, at("library") ? 0.8 : 0.35),
      light(LOCKER_X, 84, LOCKER_X, 150, 0.7, at("profile") ? 0.8 : 0.35),
      ...CANS.map(([x, p]) => light(x, TRUSS + 14, x, 150, 0.13, at(p) ? 0.3 : 0.1)),
    ].filter((l) => l.x > cx - 70 && l.x < cx + W / zz + 70);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const v = Math.max(0, Math.min(0.999, field(x / zz + cx, y / zz + cy, lights))) * (RAMP.length - 2);
        const lo = Math.floor(v);
        g.fillStyle = RAMP[v - lo > BAYER[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo];
        g.fillRect(x, y, 1, 1);
      }
    }
    if (cy < 64) house(at, flashing);
  }

  /** `view` is the world point at the canvas's top left. */
  function draw(ctx, { ramp, w, h, view, zoom, flashing }) {
    g = ctx;
    RAMP = ramp;
    W = w;
    cx = view.x;
    cy = view.y;
    zz = zoom;
    const at = (p) => s.place === p;
    shell(h, at, flashing);

    // the home crowd (History): a row per week, a fan per workout; this week's row bright, the open workout's fan on its feet
    const hiH = at("history");
    for (let tier = 0; tier < STAND_WEEKS; tier += 1) {
      const y = FLOOR - (tier + 1) * STAND_TIER;
      const reach = standReach(tier);
      px(STAND_WALL - reach, y, RAMP[1], reach, STAND_TIER);
      px(STAND_WALL - reach, y, RAMP[3], reach, 1);
      const fans = s.crowd[STAND_WEEKS - 1 - tier] || 0;
      const up = s.spot && s.spot.col === STAND_WEEKS - 1 - tier ? s.spot.row : -1;
      let seat = 0;
      for (let x = STAND_WALL - reach + 2; x < STAND_WALL - 3; x += STAND_SEAT, seat += 1) {
        if (seat >= fans) {
          px(x, y + 5, RAMP[2], 3, 2); // an empty seat
          continue;
        }
        const stood = seat === up;
        const head = stood || tier === 0 ? RAMP[8] : RAMP[hiH ? 6 : 5];
        const body = stood ? RAMP[8] : tier === 0 ? RAMP[7] : RAMP[hiH ? 5 : 4];
        const lift = stood ? 2 : 0;
        px(x + 1, y + 2 - lift, head);
        px(x, y + 3 - lift, body, 3, 4 + lift);
      }
    }


    px(-400, FLOOR, RAMP[4], 1400, 1);

    // the rack (Library): plate tree, dumbbells, program board
    const hiR = at("library");
    px(RACK_X - 34, 112, RAMP[4], 1, 38);
    px(RACK_X - 38, 148, RAMP[4], 9, 2);
    [[118, 11], [128, 9], [137, 7]].forEach(([y, h]) => {
      px(RACK_X - 39, y - (h >> 1), hiR ? RAMP[7] : RAMP[5], 3, h);
      px(RACK_X - 31, y - (h >> 1), hiR ? RAMP[6] : RAMP[5], 3, h);
      px(RACK_X - 36, y, RAMP[4], 5, 1);
    });
    for (const sy of [130, 142]) {
      px(RACK_X - 20, sy, RAMP[4], 56, 1);
      px(RACK_X - 19, sy, RAMP[3], 1, FLOOR - sy);
      px(RACK_X + 34, sy, RAMP[3], 1, FLOOR - sy);
      for (let i = 0; i < 6; i += 1) {
        const x = RACK_X - 16 + i * 8;
        const sz = 3 + (i > 2 ? 1 : 0);
        px(x, sy - sz, hiR ? RAMP[7] : RAMP[5], 2, sz);
        px(x + 2, sy - 2, RAMP[4], 2, 1);
        px(x + 4, sy - sz, hiR ? RAMP[7] : RAMP[5], 2, sz);
      }
    }
    px(RACK_X - 18, 90, RAMP[hiR ? 6 : 4], 45, 27);
    px(RACK_X - 17, 91, RAMP[1], 43, 25);
    if (s.block) programBoard(s.block);
    else {
      text("PROGRAMS", RACK_X - 11, 93, RAMP[6]);
      for (let wk = 0; wk < 6; wk += 1) for (let d = 0; d < 3; d += 1) px(RACK_X - 14 + wk * 7, 101 + d * 5, RAMP[3], 5, 3);
    }

    // the locker room (Profile), banners in the rafters
    const hiP = at("profile");
    for (let i = 0; i < 8; i += 1) {
      const x = LOCKER_X - 32 + i * 8;
      const mine = i === 3;
      px(x, 112, mine ? RAMP[hiP ? 7 : 5] : RAMP[4], 7, 38);
      px(x + 1, 113, mine ? RAMP[3] : RAMP[2], 5, 36);
      px(x + 2, 116, RAMP[4], 3, 1);
      px(x + 2, 118, RAMP[4], 3, 1);
      px(x + 4, 131, RAMP[6], 1, 2);
      if (mine) {
        px(x + 2, 122, RAMP[8], 3, 3);
        if (zz > 2.2) text("1", x + 3, 122.7, RAMP[1], 1 / 3);
      }
    }
    px(LOCKER_X - 22, 144, RAMP[5], 44, 2);
    px(LOCKER_X - 19, 146, RAMP[4], 1, 4);
    px(LOCKER_X + 18, 146, RAMP[4], 1, 4);
    banners(s.seats).forEach(({ label, earned }, i) => {
      const x = LOCKER_X - 26 + i * 24;
      const y = 63; // hang from the balcony front
      px(x, y, earned ? RAMP[hiP ? 6 : 4] : RAMP[3], 14, 15);
      px(x + 1, y + 1, RAMP[earned ? 2 : 1], 12, 12);
      px(x + 1, y + 13, RAMP[earned ? 2 : 1], 5, 2);
      px(x + 8, y + 13, RAMP[earned ? 2 : 1], 5, 2);
      if (earned) crown(x + 3, y + 4, hiP ? RAMP[8] : RAMP[7]);
      else mid(label, x + 7.5, y + 5, RAMP[hiP ? 5 : 4]);
    });
  }

  /** The folded rail: eleven rows at the balcony front. `face` (REST, SAVED, the live clock) takes it over. */
  function rail(ctx, { ramp, w, h, face, rest }) {
    g = ctx;
    RAMP = ramp;
    W = w;
    zz = 1;
    cx = HALL_PLACES.history.x - w / 2;
    cy = 54;
    shell(h, () => false, false);
    if (!face) return;
    px(cx, 56, RAMP[2], W, 7);
    mid(face.line, cx + W / 2, 57, RAMP[8]);
    if (rest) {
      px(cx, 63, RAMP[3], W, 1);
      px(cx, 63, RAMP[7], Math.round(W * (face.bar || 0)), 1);
    }
  }

  return { draw, rail };
}
