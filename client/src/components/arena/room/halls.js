/* The three rooms past the bowl, in Home's own look: flat, straight on, the same
 * on both sides, cut to the same nine steps. History is the arena's curved
 * seats with a fan for every workout; Library's dumbbell rack and Profile's
 * lockers stand on the arena's platform. Each is one full view wide and stands
 * beside the bowl (arenaEngine.js). Pure: no DOM, the same input always gives
 * the same picture. */
import { BAY, CROWN, FONT, makePix } from "./pix.js";
import { GS, drawRoom, seat, towerLamps, upscale } from "./room.js";

const BOARD_UP = 68.5; // the board hangs where Analytics' does

/* ---------- drawing ---------- */

function draw(pix) {
  const set = (x, y, v) => {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < pix.w && y < pix.h) pix.data[y * pix.w + x] = v;
  };
  const rect = (x, y, w, h, v) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v);
  };
  const text = (str, x, y, v, z = 1) => {
    for (const ch of String(str)) {
      const q = FONT[ch];
      if (q) for (let i = 0; i < 15; i++) if (q[i] === "1") rect(x + (i % 3) * z, y + ((i / 3) | 0) * z, z, z, v);
      x += 4 * z;
    }
  };
  const dith = (x, y, v) => {
    const lo = Math.floor(v);
    set(x, y, Math.max(0, Math.min(8, v - lo > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo)));
  };
  return { set, rect, text, dith };
}

/* The hung board: the arena's scoreboard, crown and all. `cells` draws the block's weeks instead of a second line. */
function board(pix, s, { l1, l2, cells }) {
  const P = draw(pix);
  const m = Math.round(pix.w / 2);
  const w = Math.max(38, 7 + 4 * Math.max(l1.length, (l2 || "").length));
  const h = cells ? 26 : 17;
  const x = Math.round(m - w / 2);
  const y = Math.round(s.oy - BOARD_UP - (cells ? 3 : 0));
  for (const c of [x + 4, x + w - 5]) P.rect(c, 0, 1, y, 3);
  P.rect(x + 1, y - 1, w - 2, 1, 3);
  P.rect(x + 1, y - 2, w - 2, 1, 4);
  P.rect(x, y, w, h, 4);
  P.rect(x + 1, y + 1, w - 2, h - 2, 0);
  CROWN.forEach((row, b) => [...row].forEach((c, a) => c === "#" && P.set(m - 4 + a, y - 9 + b, b < 1 ? 8 : 7)));
  const mid = (str, ty, v) => P.text(str, Math.round(x + w / 2 - (str.length * 4 - 1) / 2), ty, v);
  mid(l1, y + 3, 6);
  if (!cells) mid(l2, y + 10, 8);
  else {
    const days = Math.max(1, ...cells.map((c) => c.length));
    const sx = Math.min(6, Math.floor((w - 6) / cells.length));
    const sy = Math.min(4, Math.max(2, Math.floor(14 / days)));
    const x0 = Math.round(x + (w - (cells.length * sx - 2)) / 2);
    cells.forEach((week, a) => week.forEach((c, d) => P.rect(x0 + a * sx, y + 10 + d * sy, sx - 2, Math.max(1, sy - 1), c === 2 ? 8 : c === 1 ? 6 : 3)));
  }
  return y - 9;
}

/* ---------- History: the seats ---------- */

const STAND_ROWS = 11;
const ROW_H = 5;
const DAYS = 7;
const SEAT_W = 4;
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/* The rows bend the way the bowl's far side does: highest in the middle. */
const bendAt = (dx, r) => (dx / 50) ** 2 * (4 + r * 0.2);

/* The arena from its floor, looking at the seats: a row for each week, the
   last seven days in front, and a section for each day, today's on the right.
   A workout fills its section; the open one is on its feet. */
function history(room, s, { power, crowd, spot }) {
  drawRoom(room, s, { power });
  const P = draw(room);
  const m = Math.floor(room.w / 2);
  const front = Math.round(s.oy + 8);
  const section = Math.min(14, Math.floor(room.w / DAYS));
  const lift = (dx, r) => Math.round(front - r * ROW_H + bendAt(dx, r));
  const towers = towerLamps(s);
  for (let x = 0; x < room.w; x++) {
    const dx = x + 0.5 - room.w / 2;
    const wall = lift(dx, 0);
    for (let y = lift(dx, STAND_ROWS) - 1; y < room.h; y++) {
      let v = 1.1;
      for (const t of towers) {
        // each beam crosses the seats to the middle of the front row
        const ax = m - t.x;
        const ay = front - 10 - t.top;
        const k = ((x - t.x) * ax + (y - t.top) * ay) / (ax * ax + ay * ay);
        if (k > 0) v += power * 1.7 * Math.max(0, 1 - Math.hypot(x - t.x - ax * k, y - t.top - ay * k) / (4 + k * 20)) * Math.max(0, 1 - k * 0.45);
      }
      if (y > wall + 3) v = 1.4 + power * 4.4 * Math.max(0, 1 - Math.hypot(dx / 44, (y - front - 12) / 11));
      P.dith(x, y, v);
    }
    P.rect(x, wall, 1, 1, 5);
    P.rect(x, wall + 1, 1, 2, 2);
    P.rect(x, wall + 3, 1, 1, 0);
  }
  for (const t of towers) P.rect(t.x, t.top, 1, lift(t.x - m, 0) - t.top, 4);

  const heads = [];
  const half = Math.floor((section - 3) / SEAT_W / 2); // seats either side of a section's middle
  const seatsOut = Math.ceil(room.w / 2 / section);
  for (let r = STAND_ROWS - 1; r >= 0; r--) {
    const week = STAND_ROWS - 1 - r;
    for (let c = -seatsOut; c <= seatsOut; c++) {
      const day = c + (DAYS - 1) / 2;
      const n = (day >= 0 && day < DAYS && crowd[week]?.[day]) || 0;
      const up = spot && n && spot.week === week && spot.day === day;
      for (let q = -half; q <= half; q++) {
        const x = Math.round(room.w / 2 + c * section) + q * SEAT_W;
        const y = lift(x - room.w / 2, r) - 2;
        const g = hash(x, r);
        if (!n) {
          // the house crowd, as dim as on Home, so the stands are never empty
          P.rect(x - 1, y, 3, 1, 2);
          if (g < 0.62) P.set(x + (g < 0.3 ? -1 : 0), y - 1, g < 0.06 ? 5 : g < 0.34 ? 4 : 3);
          continue;
        }
        const top = y - 2 - (up ? 1 : 0) - (g > 0.7 ? 1 : 0); // no two fans quite the same height
        const body = up ? 8 : Math.min(7, 5 + (r ? 0 : 1) + (n > 1 ? 1 : 0) + (g < 0.3 ? 1 : 0));
        P.rect(x - 2, top, 5, y - top + 1, 1);
        P.rect(x - 1, top + 1, 3, y - top, body);
        P.rect(x, top, 1, 1, up || !r || g > 0.85 ? 8 : 7);
        if (up) for (const a of [-1, 1]) P.rect(x + a, top - 1, 1, 2, 8); // arms in the air
        heads.push([x * GS, top * GS]);
      }
    }
  }
  return heads;
}

/* ---------- things on the platform, in fine pixels ---------- */

/* A weight seen end on: rim, face, hub. */
function disc(P, cx, cy, r, lit) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 0.35) continue;
      if (d > r - 0.8) P.set(cx + x, cy + y, y < 0 ? lit + 3 : lit + 1);
      else if (d < Math.max(1.2, r * 0.24)) P.set(cx + x, cy + y, 8);
      else if (d < Math.max(1.2, r * 0.24) + 1.2) P.set(cx + x, cy + y, 0);
      else P.dith(cx + x, cy + y, lit + (d > r - 2 ? -1 : 0.35 - y / r / 2));
    }
  }
}

/* The soft dark a thing leaves on the floor. */
function floorShade(P, cx, y, half) {
  for (let j = 0; j < 5; j++) for (let x = -half + j * 2; x <= half - j * 2; x++) if ((x + j) & 1) P.set(cx + x, y + j, 1);
}

const RACK = { half: 58, tiers: [[-60, 5, 11], [-38, 6, 9], [-13, 8, 7]] };
function rack(fine, s, power) {
  const P = draw(fine);
  const cx = fine.w >> 1;
  const y = Math.round(s.oy * GS) + 4;
  const lit = power > 0.5 ? 4 : 3;
  floorShade(P, cx, y, RACK.half + 8);
  // two legs with feet, a back panel between them, and a shelf under each row
  P.rect(cx - RACK.half + 3, y - 70, RACK.half * 2 - 6, 64, 1);
  for (const q of [-1, 1]) {
    const x = cx + q * RACK.half - 2;
    P.rect(x - 1, y - 75, 6, 76, 0);
    P.rect(x, y - 74, 4, 74, 5);
    P.rect(x, y - 74, 1, 74, 7);
    P.rect(x, y - 75, 4, 1, 8);
    P.rect(x - 4, y - 2, 12, 3, 5);
    P.rect(x - 4, y - 3, 12, 1, 7);
  }
  for (const [dy, r, n] of RACK.tiers) {
    const step = (RACK.half * 2 - 12) / n;
    for (let i = 0; i < n; i++) disc(P, Math.round(cx + (i - (n - 1) / 2) * step), y + dy - r, r, lit);
    P.rect(cx - RACK.half + 2, y + dy + 1, RACK.half * 2 - 4, 1, 8);
    P.rect(cx - RACK.half + 2, y + dy + 2, RACK.half * 2 - 4, 3, 4);
    P.rect(cx - RACK.half + 2, y + dy + 5, RACK.half * 2 - 4, 1, 0);
  }
}

const LOCKERS = 7;
const LOCKER = { w: 17, h: 74 };
function lockers(fine, s, { power, earned }) {
  const P = draw(fine);
  const cx = fine.w >> 1;
  const y = Math.round(s.oy * GS) + 2;
  const x0 = cx - Math.floor((LOCKERS * LOCKER.w) / 2);
  const top = y - LOCKER.h;
  floorShade(P, cx, y, LOCKERS * LOCKER.w * 0.5 + 6);
  P.rect(x0 - 3, top - 5, LOCKERS * LOCKER.w + 6, LOCKER.h + 6, 0);
  P.rect(x0 - 2, top - 4, LOCKERS * LOCKER.w + 4, 1, 8);
  P.rect(x0 - 2, top - 3, LOCKERS * LOCKER.w + 4, 3, 5);
  P.rect(x0 - 2, y - 3, LOCKERS * LOCKER.w + 4, 3, 4);
  for (let i = 0; i < LOCKERS; i++) {
    const x = x0 + i * LOCKER.w;
    const away = Math.abs(i - (LOCKERS - 1) / 2);
    if (!away) {
      // yours stands open, lit from inside: the crown on the shelf, a pair of plates below
      for (let b = 0; b < LOCKER.h - 3; b++) for (let a = 0; a < LOCKER.w; a++) P.dith(x + a, top + b, 1.2 + power * 3.2 * Math.max(0, 1 - Math.hypot((a - 8) / 14, (b - 12) / 40)));
      P.rect(x, top, 1, LOCKER.h - 3, 7);
      P.rect(x + LOCKER.w - 1, top, 1, LOCKER.h - 3, 7);
      P.rect(x + 1, top + 21, LOCKER.w - 2, 2, 6);
      if (earned[0]) CROWN.forEach((row, b) => [...row].forEach((c, a) => c === "#" && P.set(x + 4 + a, top + 14 + b, 8)));
      disc(P, x + 8, y - 11, 7, 4);
      continue;
    }
    for (let b = 0; b < LOCKER.h - 3; b++) for (let a = 1; a < LOCKER.w - 1; a++) P.dith(x + a, top + b, 2.1 + power * (1.7 - away * 0.35) * Math.max(0, 1 - b / 60));
    P.rect(x + 1, top, 1, LOCKER.h - 3, 4);
    P.rect(x + LOCKER.w - 1, top, 1, LOCKER.h - 3, 0);
    P.rect(x, top, 1, LOCKER.h - 3, 0);
    for (let v = 0; v < 3; v++) P.rect(x + 5, top + 6 + v * 4, LOCKER.w - 9, 2, 0);
    // handles face your locker, so the wall is the same on both sides
    P.rect(i < LOCKERS / 2 ? x + LOCKER.w - 5 : x + 4, top + 32, 2, 8, 7);
  }
  // the bench in front
  const by = y + 6;
  P.rect(cx - 47, by - 1, 94, 7, 0);
  P.rect(cx - 46, by, 92, 1, 8);
  P.rect(cx - 46, by + 1, 92, 3, 5);
  for (const q of [-1, 1]) {
    P.rect(cx + q * 34 - 2, by + 4, 4, 9, 4);
    P.rect(cx + q * 34 - 5, by + 12, 10, 2, 6);
  }
}

function flag(P, x, y, on, label) {
  P.rect(x - 7, y, 15, 17, on ? 6 : 3);
  P.rect(x - 6, y + 1, 13, 14, on ? 2 : 1);
  P.rect(x - 6, y + 15, 13, 1, on ? 2 : 1);
  P.rect(x - 1, y + 14, 3, 3, 1);
  if (!label) return CROWN.forEach((row, b) => [...row].forEach((c, i) => c === "#" && P.set(x - 4 + i, y + 4 + b, on ? 8 : 4)));
  return P.text(label, x - (label.length * 4 - 1) / 2 + 0.5, y + 5, on ? 8 : 4);
}

/**
 * A room as a fine picture (`w * GS` by `h * GS`).
 * - lines: [l1, l2] for the board; cells: the block's weeks (Library only)
 * - crowd: each week's workouts by day, oldest first, STAND_ROWS long; spot: { week, day, nth } the open workout, or null (History)
 * - earned: [first workout, 100, 1K] (Profile): the crown on your shelf and the two banners
 * The picture's `crown` is the row the board's crown starts at (room pixels). `heads` lists each fan's head as [x, y] (2 x 2 fine pixels), for camera flashes.
 */
export function drawHall(name, { w, h, power = 1, lines, cells = null, crowd = [], spot = null, earned = [] }) {
  const s = seat("analytics", { w, h });
  const room = makePix(w, h);
  let heads = [];
  if (name === "history") heads = history(room, s, { power, crowd, spot });
  else drawRoom(room, s, { power });
  if (name === "profile") {
    const P = draw(room);
    const out = Math.min(38, Math.floor(w / 2) - 8);
    [-1, 1].forEach((q, i) => flag(P, Math.round(w / 2) + q * out, Math.round(s.oy - 68), earned[i + 1], ["100", "1K"][i]));
  }
  const crown = board(room, s, { l1: lines[0], l2: lines[1], cells });
  const fine = makePix(w * GS, h * GS);
  upscale(fine, room);
  if (name === "library") rack(fine, s, power);
  if (name === "profile") lockers(fine, s, { power, earned });
  fine.crown = crown;
  fine.heads = heads;
  return fine;
}
