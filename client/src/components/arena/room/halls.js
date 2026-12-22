/* The three halls in the arena's own look: History's stands, Library's weight
 * room, Profile's locker room. Same tracer, same nine steps, same hung board
 * as Home and Analytics. Each hall is one full view wide and stands beside the
 * bowl (arenaEngine.js). Pure: no DOM, the same input always gives the same
 * picture. */
import { BAY, CROWN, FONT, makePix } from "./pix.js";
import { GS, HD, PLAT, project, upscale } from "./room.js";
import { box, cyl, paintLayer, post, shade } from "./gear.js";

const hyp = Math.hypot;

/* Where you stand in each hall. `rows` as in room.js: the floor's middle, up from the bottom edge. */
const HALL_SEATS = {
  history: { tilt: 22, zoom: 1, rows: 18, k: 0.47, turn: -13 },
  library: { tilt: 20, zoom: 1, rows: 19, k: 0.64, turn: -24 },
  profile: { tilt: 17, zoom: 1, rows: 17, k: 0.6, turn: 20 },
};
const BOARD_UP = 68.5; // the board hangs where Analytics' does

const hallSeat = (name, { w, h }) => {
  const s = HALL_SEATS[name];
  return { w, h, tilt: s.tilt, yaw: 0, zoom: s.zoom, oy: h - s.rows, closed: false };
};

/* ---------- furniture, in inches ---------- */

const STAND_ROWS = 11;
const STAND_SEATS = 17;
const TIER = { up: 6.4, back: 9.5, half: 74 };
function stands() {
  const o = [];
  for (let r = 0; r < STAND_ROWS; r++) {
    const z = 34 - r * TIER.back;
    o.push(box(-TIER.half, r ? r * TIER.up - TIER.up : 0, z - TIER.back, TIER.half, (r + 1) * TIER.up, z, r % 2 ? "vinyl" : "floor"));
  }
  for (const x of [-TIER.half - 2.4, TIER.half + 0.4]) {
    for (let r = 0; r < STAND_ROWS; r += 5) o.push(box(x, 0, 32 - r * TIER.back, x + 2, (r + 1) * TIER.up + 15, 34 - r * TIER.back, "paint"));
    o.push(cyl([x + 1, TIER.up + 15, 33], [x + 1, 11 * TIER.up + 15, 33 - 10 * TIER.back], 1, "steel"));
  }
  return o;
}
/* A row fills from its middle outwards: the n-th fan's seat. */
const seatOrder = (n) => (STAND_SEATS - 1) / 2 + (n % 2 ? (n + 1) / 2 : -n / 2);
/* A seat's spot: the middle of its tread. */
const seatAt = (row, i) => [(i - (STAND_SEATS - 1) / 2) * 8.4, (row + 1) * TIER.up, 34 - row * TIER.back - TIER.back / 2];

function dumbbell(x, y, z, r) {
  return [cyl([x, y, z - 5.4], [x, y, z + 5.4], 0.8, "steel"), cyl([x, y, z - 6.6], [x, y, z - 2.4], r, "iron", { plate: "d" }), cyl([x, y, z + 2.4], [x, y, z + 6.6], r, "iron", { plate: "d" })];
}
function weightRoom() {
  const o = [];
  for (const x of [-22, 60]) o.push(box(x - 1.4, 0, -14, x + 1.4, 40, -11, "paint"), box(x - 1.4, 0, -14, x + 1.4, 2.4, 14, "paint"), box(x - 1.4, 2, -2, x + 1.4, 17, 1, "paint"));
  [[13, 6, 3.9], [31, -6, 3.2]].forEach(([y, z, r0], t) => {
    o.push(box(-22, y, z - 8, 60, y + 1.6, z - 6, "paint"), box(-22, y, z + 5, 60, y + 1.6, z + 7, "paint"));
    for (let i = 0; i < 8; i++) o.push(...dumbbell(-15.5 + i * 10, y + 1.6 + r0 + (i > 3 ? 0.5 : 0), z, r0 + (i > 3 ? 0.5 : 0) - (t ? 0.2 : 0)));
  });
  // the plate tree
  const X = -48;
  o.push(post(X, 0, 46), box(X - 11, 0, -2, X + 11, 2.4, 2, "paint"), box(X - 2, 0, -11, X + 2, 2.4, 11, "paint"));
  [[13, 8.8, 2.4], [30, 6.8, 2.2], [42, 4.6, 1.8]].forEach(([y, r, w]) => {
    for (const s of [-1, 1]) {
      o.push(cyl([X, y, 0], [X + s * 12, y, 0], 0.9, "steel"));
      for (let k = 0; k < 2; k++) o.push(cyl([X + s * (2.4 + k * (w + 0.4)), y, 0], [X + s * (2.4 + k * (w + 0.4) + w), y, 0], r - k * 0.6, "iron", { plate: "p" }));
    }
  });
  return o;
}

const LOCKERS = 7;
const MINE = 3;
const LK = { w: 16, h: 62, z: -14 };
const lockerX = (i) => (i - LOCKERS / 2) * LK.w;
function lockerRoom() {
  const o = [box(lockerX(0) - 1, 0, LK.z - 18, lockerX(LOCKERS) + 1, 4, LK.z, "paint"), box(lockerX(0) - 1, LK.h, LK.z - 18, lockerX(LOCKERS) + 1, LK.h + 2.4, LK.z + 0.6, "paint")];
  for (let i = 0; i < LOCKERS; i++) {
    const x = lockerX(i);
    if (i === MINE) {
      // yours stands open: a shelf, a belt, a pair of plates
      o.push(box(x, 4, LK.z - 18, x + LK.w, LK.h, LK.z - 16, "paint"), box(x, 4, LK.z - 16, x + 0.8, LK.h, LK.z, "paint"), box(x + LK.w - 0.8, 4, LK.z - 16, x + LK.w, LK.h, LK.z, "paint"));
      o.push(box(x, 45, LK.z - 16, x + LK.w, 46.4, LK.z - 1, "steel"), box(x - 0.9, 4, LK.z, x, LK.h, LK.z + 13, "paint"));
      o.push(cyl([x + 8, 11, LK.z - 9], [x + 8, 11, LK.z - 6.6], 6.6, "iron", { plate: "p" }), cyl([x + 8, 9.2, LK.z - 5], [x + 8, 9.2, LK.z - 3], 4.8, "iron", { plate: "p" }));
      continue;
    }
    o.push(box(x + 0.5, 4, LK.z - 18, x + LK.w - 0.5, LK.h, LK.z, "vinyl"));
    for (let v = 0; v < 3; v++) o.push(box(x + 4, 51 + v * 3, LK.z, x + LK.w - 4, 52.2 + v * 3, LK.z + 0.5, "iron"));
    o.push(box(x + LK.w - 3.6, 30, LK.z, x + LK.w - 2.2, 35, LK.z + 1.2, "steel"));
  }
  o.push(box(-46, 15, 14, 46, 17.4, 25, "vinyl"));
  for (const x of [-34, 34]) o.push(box(x - 1.4, 0, 18, x + 1.4, 15, 21, "paint"), box(x - 7, 0, 17, x + 7, 1.8, 22, "paint"));
  return o;
}
const SETS = { history: stands, library: weightRoom, profile: lockerRoom };

/* ---------- pictures ---------- */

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

/* Wall, floor and light: two lamps cross on the floor the way the towers do on the platform. */
function shell(pix, s, power, from) {
  const P = draw(pix);
  const [mx, my] = project(s, 0, 0, 0);
  const joint = Math.round(project(s, 0, 0, -36)[1]);
  const lamps = [-34, 34].map((x) => [mx + x, my - 74]);
  for (let y = from; y < pix.h; y++) {
    for (let x = 0; x < pix.w; x++) {
      let v = 0.05 + 0.12 * Math.max(0, Math.min(1, (y - my + 110) / 110)) ** 2;
      for (const [lx, ly] of lamps) {
        const ax = mx - lx;
        const ay = my - 6 - ly;
        const qx = x + 0.5 - lx;
        const qy = y + 0.5 - ly;
        const d = hyp(qx, qy);
        const len = hyp(ax, ay);
        if (d < 1 || d > len * 1.25) continue;
        const g = Math.acos(Math.max(-1, Math.min(1, (qx * ax + qy * ay) / (d * len))));
        if (g < 0.42) v += power * 0.42 * (1 - g / 0.42) ** 1.3 * (1 - (0.35 * d) / len);
        v += power * 0.5 * Math.max(0, 1 - d / 8);
      }
      if (y >= joint) v += Math.max(0, 1 - hyp((x - mx) / 54, (y - my + 2) / 21)) ** 1.3 * 0.42 * power + 0.05;
      else if ((x - Math.round(mx) + 500) % 25 === 0) v += 0.06;
      P.dith(x, y, Math.min(0.84, v) * 7);
    }
  }
  if (joint >= from) P.rect(0, joint, pix.w, 1, 4);
  for (const [lx, ly] of lamps) {
    P.rect(lx, 0, 1, ly, 3);
    P.rect(lx - 3, ly - 3, 7, 4, 3);
    for (let k = 0; k < 3; k++) P.rect(lx - 2 + k * 2, ly, 1, 2, power > 0.5 ? 8 : 5);
  }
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

/* One fan, feet at x, y in fine pixels. */
function fan(P, x, y, { head, body, up }) {
  const h = up ? 8 : 5;
  P.rect(x - 3, y - h - 1, 6, h + 1, 0);
  P.rect(x - 2, y - h - 4, 4, 4, 0);
  P.rect(x - 2, y - h, 4, h, body);
  P.rect(x - 1, y - h - 3, 2, 3, head);
  if (up) for (const s of [-3, 2]) P.rect(x + s, y - h - 5, 1, 6, 8); // arms in the air
}

/**
 * A hall as a fine picture (`w * GS` by `h * GS`).
 * - lines: [l1, l2] for the board; cells: the block's weeks (Library only)
 * - crowd: workouts per week, oldest first, STAND_ROWS long; spot: { col, row } the open workout, or null (History)
 * - earned: [bool, bool, bool] the three banners (Profile)
 * The picture's `crown` is the row the board's crown starts at (room pixels). `heads` lists each fan's head as [x, y] (2 x 3 fine pixels), for camera flashes.
 */
export function drawHall(name, { w, h, power = 1, from = 0, lines, cells = null, crowd = [], spot = null, earned = [] }) {
  const s = hallSeat(name, { w, h });
  const { k, turn } = HALL_SEATS[name];
  const room = makePix(w, h);
  shell(room, s, power, from);
  if (name === "profile") {
    // banners hang on the wall behind the lockers
    const P = draw(room);
    // a narrow phone: the right-hand pair moves in, just enough to stay whole
    const over = Math.max(0, 50 - Math.floor(w / 2));
    [[-36, ""], [27 - Math.ceil(over / 2), "100"], [42 - over, "1K"]].forEach(([dx, label], i) => flag(P, Math.round(w / 2 + dx), Math.round(s.oy - 66), earned[i], label));
  }
  const crown = board(room, s, { l1: lines[0], l2: lines[1], cells });
  const fine = makePix(w * GS, h * GS);
  fine.crown = crown;
  upscale(fine, room);
  const cam = { yaw: turn, pitch: s.tilt, d: HD / k, at: [0, -PLAT / k, 0], f: (HD * s.zoom) / (w / 2) };
  paintLayer(fine, shade(SETS[name](), cam, { W: w * GS, H: h * GS, oy: s.oy * GS, pow: power, boards: () => true }));
  const P = draw(fine);
  fine.heads = [];
  const a = (turn * Math.PI) / 180;
  const at = ([x, y, z]) => project({ ...s, yaw: 0 }, (x * Math.cos(a) - z * Math.sin(a)) * k, y * k + 0, (x * Math.sin(a) + z * Math.cos(a)) * k).map((v) => Math.round(v * GS));
  if (name === "history") {
    for (let r = STAND_ROWS - 1; r >= 0; r--) {
      const n = crowd[STAND_ROWS - 1 - r] || 0;
      // a seat past the end of a full row stands up its last fan
      const up = spot && spot.col === STAND_ROWS - 1 - r ? Math.min(spot.row, n - 1, STAND_SEATS - 1) : -1;
      const order = Array.from({ length: STAND_SEATS }, (_, i) => i).reverse(); // outside in, so nobody is drawn over
      for (const i of order) {
        const [x, y] = at(seatAt(r, seatOrder(i)));
        if (i >= n) P.rect(x - 2, y - 2, 4, 2, 1);
        else {
          fan(P, x, y, i === up ? { head: 8, body: 8, up: true } : { head: r ? 6 : 8, body: r ? 5 : 7 });
          fine.heads.push([x - 1, y - (i === up ? 8 : 5) - 3]);
        }
      }
    }
  }
  if (name === "profile") {
    // the crown on your shelf, once you have a workout
    const [x, y] = at([lockerX(MINE) + 8, 52, LK.z - 9]);
    if (earned[0]) CROWN.forEach((row, b) => [...row].forEach((c, i) => c === "#" && P.set(x - 4 + i, y - 3 + b, 8)));
  }
  return fine;
}

function flag(P, x, y, on, label) {
  P.rect(x - 7, y, 15, 17, on ? 6 : 3);
  P.rect(x - 6, y + 1, 13, 14, on ? 2 : 1);
  P.rect(x - 6, y + 15, 13, 1, on ? 2 : 1);
  P.rect(x - 1, y + 14, 3, 3, 1);
  if (!label) return CROWN.forEach((row, b) => [...row].forEach((c, i) => c === "#" && P.set(x - 4 + i, y + 4 + b, on ? 8 : 4)));
  return P.text(label, x - (label.length * 4 - 1) / 2 + 0.5, y + 5, on ? 8 : 4);
}
