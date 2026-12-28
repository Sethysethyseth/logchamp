/* The three places behind the scoreboard, each its own part of the arena:
 * - History: on the floor, looking up at one side of the stands.
 * - Library: the weight room under those stands. The ceiling is their
 *   underside, stepping down to a gate that opens on the platform.
 * - Profile: the locker room, lockers on three sides.
 * Library and Profile are real rooms in the bowl's own units (room.js): every
 * pixel of floor, wall and ceiling is looked up through one lens, and the
 * furniture is traced like the platform's gear. Each picture is one full view
 * wide (arenaEngine.js). Pure: no DOM, the same input always gives the same
 * picture, so a worker can draw them too (hallWorker.js). */
import { box, cyl, paintLayer, shade } from "./gear.js";
import { drawConfetti, drawKeepsakes, LIGHTS, ROOF } from "./keepsakes.js";
import { BAY, CROWN, FONT, makePix } from "./pix.js";
import { GS, HD, drawRoom, project, upscale } from "./room.js";

const BOARD_UP = 68.5; // the board hangs where Analytics' does
const FLOOR_ROWS = 20.5; // and so does the floor's middle, up from the bottom edge

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));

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

/* The two lamps every room has, on the columns of the bowl's towers. */
const lampsOf = (s) => [-1, 1].map((q) => ({ x: Math.round(s.w / 2) + Math.round(q * 38 * s.zoom), y: Math.round(s.oy - 62 * s.zoom) }));

/* The week 3 lights: a second head on each column, and masts further out along the wall. */
const moreLamps = (s) =>
  [-1, 1].flatMap((q) => {
    const [m, y] = [s.w / 2, Math.round(s.oy - 62 * s.zoom)];
    const at = (n) => Math.round(m) + Math.round(q * n * s.zoom);
    const out = [{ x: at(38), y: y + 6 }, { x: at(47), y: y + 2 }];
    for (let far = 62; far < m; far += 15) out.push({ x: at(far), y: y + 3 });
    return out.map((l) => ({ ...l, to: Math.round(m) - q * 22, dim: 0.44 / out.length })); // across to the other side
  });

/* Light in the air: a beam from each lamp to a spot on the picture (or its own), as in the bowl. */
function beams(lamps, mx, ty, half) {
  const all = lamps.map(({ x, y, to: tx = mx, dim = 1 }) => ({ dim, x: x + 0.5, y, ax: tx - x, ay: ty - y, len: Math.hypot(tx - x, ty - y) }));
  return (x, y) => {
    let v = 0;
    for (const l of all) {
      const qx = x + 0.5 - l.x;
      const qy = y + 0.5 - l.y;
      const d = Math.hypot(qx, qy);
      if (d < 1 || d > l.len * 1.2) continue;
      const g = Math.acos(Math.max(-1, Math.min(1, (qx * l.ax + qy * l.ay) / (d * l.len))));
      if (g < half) v += l.dim * 3.7 * (1 - g / half) ** 1.3 * (1 - (0.4 * d) / l.len);
      v += (0.4 + 0.6 * l.dim) * 3.4 * Math.max(0, 1 - d / 8);
    }
    return v;
  };
}
function lampHeads(P, lamps, foot) {
  for (const { x, y } of lamps) {
    if (foot) P.rect(x, y, 1, foot(x) - y, 4);
    else P.rect(x, 0, 1, y - 4, 3);
    P.rect(x - 3, y - 4, 7, 4, 2);
    for (let k = 0; k < 3; k++) P.rect(x - 2 + k * 2, y - 3, 1, 2, 8);
  }
}

/* ---------- History: the stands ---------- */

const STAND_ROWS = 11;
const DAYS = 7;
const NEAR = 1.3; // how big the front row is drawn, and how much smaller each row behind it
const SHRINK = 0.938;
const sizeAt = (r) => NEAR * SHRINK ** r;
const ROW_UP = 5.1;
/* Room pixels from the front row's feet up to row r's, from the resting seat. */
const climb = (r) => (ROW_UP * NEAR * (1 - SHRINK ** r)) / (1 - SHRINK);

/* The rest of the house grows with every workout you have ever finished (Seth,
   Dec 23): most of it in the first ten weeks or so (40 workouts), then slowly
   until every seat is taken at the 1,000 banner. */
const houseFull = (workouts) => {
  const n = Math.max(0, workouts);
  return Math.min(1, 0.08 + 0.64 * Math.min(1, n / 40) + 0.28 * Math.sqrt(Math.max(0, n - 40) / 960));
};

/* A row for each week, the last seven days in front, and a block of seats for
   each day, today's on the right, with stairs between them. Rows get smaller
   and dimmer as they climb. A workout fills its block; the open one is on its
   feet. Returns the fans to draw on the fine picture, and where the wall behind
   the last row is. Under an open roof the upper deck is three rows. */
function stands(room, s, { power, crowd, spot, house, weeks }) {
  const P = draw(room);
  const W = room.w;
  const near = s.zoom;
  const front = Math.round(s.oy + 7 * near);
  const span = Math.min(17.5, W / DAYS / NEAR); // one block and its stairs, at size 1
  const size = (r) => near * sizeAt(r);
  // the sides of the bowl come toward you
  const lift = (dx, r) => front - near * climb(r) + (dx / (52 * near)) ** 2 * (7 - r * 0.32) * near;
  const open = weeks >= ROOF;
  const more = weeks >= LIGHTS ? moreLamps(s) : [];
  const lamps = [...lampsOf(s), ...more];
  const air = beams(lamps, W / 2, front - 12, 0.38);
  const top = STAND_ROWS;
  for (let x = 0; x < W; x++) {
    const dx = x + 0.5 - W / 2;
    const rows = Array.from({ length: top + 1 }, (_, r) => Math.round(lift(dx, r)));
    const wall = rows[0];
    const lit = (y) => air(x, y) * power;
    // the upper deck and the dark above it
    for (let y = 0; y < rows[top]; y++) P.dith(x, y, 0.35 + 0.7 * clamp01(1 - (rows[top] - y) / 90) + lit(y) * 0.7);
    for (let r = top - 1; r >= 0; r--) {
      const k = size(r);
      const far = r / top;
      const u = dx / (span * k) + DAYS / 2;
      const inBlock = (u - Math.floor(u)) * span * k; // px into this block
      const stairs = inBlock < 1.6 * k || inBlock > (span - 1.6) * k;
      const y1 = rows[r];
      const y0 = rows[r + 1];
      for (let y = y0; y < y1; y++) {
        const down = (y - y0) / Math.max(1, y1 - y0); // 0 at the row behind's edge
        if (stairs) P.dith(x, y, (y - y0) % 3 === 0 ? 5 - far * 1.8 : 2.4 - far * 0.8 + lit(y) * 0.5);
        else P.dith(x, y, (y === y0 ? 0 : 0.6 + down * 1.3) + lit(y) * 0.95 + (1 - far) * 0.6);
      }
      // the tread's edge catches the light
      if (!stairs) P.dith(x, y1 - 1, 4.9 - far * 1.9 + lit(y1) * 0.7);
    }
    // the rim behind the last row
    P.rect(x, rows[top] - 6, 1, 6, 2);
    P.rect(x, rows[top] - 6, 1, 1, 4);
    P.rect(x, rows[top] - 1, 1, 1, 0);
    // the barrier, and the floor you stand on
    for (let y = wall; y < room.h; y++) {
      const q = y - wall;
      if (q < 9) P.dith(x, y, q === 0 ? 6 : q === 1 ? 3 : q === 8 ? 0 : 1.6 + power * 1.3 * clamp01(1 - Math.abs(dx) / 60) * (1 - q / 9) + ((x + 500) % 13 === 0 ? -1.2 : 0));
      else P.dith(x, y, 1 + power * 4.6 * clamp01(1 - Math.hypot(dx / 46, (y - front - 17) / 12)));
    }
  }
  // the upper deck's crowd, curving with the rim
  for (let r = 0; r < (open ? 3 : 9); r++) {
    for (let x = r % 2; x < W; x += 3) {
      const g = hash(x, r + 40);
      const y = Math.round(lift(x - W / 2, top) - 10 - r * 4.2 - (g > 0.5 ? 1 : 0));
      if (g < house * 0.9) P.set(x, y, g < 0.05 ? 5 : g < 0.25 ? 3 : 2);
    }
  }
  lampHeads(P, more.filter((l) => Math.abs(l.x - W / 2) > 40), (x) => Math.round(lift(x - W / 2, top)) - 6);
  lampHeads(P, lampsOf(s), (x) => Math.round(lift(x - W / 2, 0)) + 9);
  lampHeads(P, more.filter((l) => Math.abs(l.x - W / 2) <= 40), (x) => Math.round(lift(x - W / 2, 0)) + 9);

  const fans = [];
  const out = Math.ceil(W / 2 / (span * size(top - 1))) + 1;
  for (let r = top - 1; r >= 0; r--) {
    const k = size(r);
    const week = top - 1 - r;
    for (let c = -out; c <= out; c++) {
      const day = c + (DAYS - 1) / 2;
      const n = (day >= 0 && day < DAYS && crowd[week]?.[day]) || 0;
      const up = Boolean(spot && n && spot.week === week && spot.day === day);
      for (let q = 0; q < 4; q++) {
        const dx = (c * span + (q - 1.5) * ((span - 4) / 3.5)) * k;
        const x = W / 2 + dx;
        const g = hash(q + c * 7, r + 3);
        if (x < -3 || x > W + 3 || (!n && g >= house)) continue;
        fans.push({ x: Math.round(x * GS), y: Math.round((lift(dx, r) - 1.2) * GS), k, r, n, up, g });
      }
    }
  }
  return { fans, lamps, rim: (x) => Math.round(lift(x - W / 2, top)) - 6 };
}

/* One fan, feet at x, y. The house crowd stays dimmer than your own weeks, which are lit. */
function fan(P, { x, y, k, r, n, up, g }, crowned) {
  const w = k > 1.12 ? 5 : k > 0.85 ? 4 : 3;
  const h = Math.round((up ? 7 : 5) * k + (g > 0.6 ? 1 : 0));
  const x0 = x - (w >> 1);
  const hw = w > 3 ? w - 2 : 1; // the head
  const hx = x0 + 1;
  const hh = k > 1 ? 3 : 2;
  const far = r / STAND_ROWS;
  const body = up ? 8 : n ? Math.min(7, Math.round(6.2 - far * 1.4 + (n > 1 ? 1 : 0) - (g < 0.3 ? 0.8 : 0))) : (g * 7) % 1 < 0.45 && r < 8 ? 4 : 3;
  P.rect(x0 - 1, y - h, w + 2, h, 0);
  P.rect(hx - 1, y - h - hh, hw + 2, hh, 0);
  P.rect(x0, y - h + 1, w, h - 1, body);
  if (n) P.rect(x0, y - h + 1, w, 1, Math.min(8, body + 1)); // shoulders
  P.rect(hx, y - h - hh + 1, hw, hh, up ? 8 : n ? (r < 5 || g > 0.5 ? 8 : 7) : (g * 13) % 1 < 0.4 ? 6 : 5);
  if (crowned) {
    // everyone at the 1,000th workout wears one
    const top = y - h - hh;
    P.rect(hx - 2, top - 2, hw + 4, 3, 0);
    P.rect(hx - 1, top, hw + 2, 1, n ? 8 : 7);
    for (let a = -1; a <= hw; a += 2) P.set(hx + a, top - 1, n ? 8 : 7);
  }
  if (up) for (const a of [x0 - 1, x0 + w]) P.rect(a, y - h - hh, 1, hh + 2, 8); // arms in the air
  return n ? [hx, y - h - hh + 1] : null;
}

/* ---------- the rooms under the stands ---------- */

/** The way in to a place: the camera starts this much further back, its floor this many rows higher. */
export const BACK = { zoom: 0.86, up: 4 };
/* `push` 1 = where the camera stands, 0 = BACK. */
export const underSeat = ({ w, h, tilt, push = 1 }) => ({ w, h, tilt, yaw: 0, zoom: 1 - (1 - BACK.zoom) * (1 - push), oy: h - FLOOR_ROWS - BACK.up * (1 - push), closed: true });

/* The first surface behind a pixel of a room `hw` to each side, its back wall
   at `zb`, under `roof`: [from, to, height] bands from the back wall forward. */
function lens(s, { hw, zb, roof }) {
  const p = (s.tilt * Math.PI) / 180;
  const sp = Math.sin(p);
  const cp = Math.cos(p);
  const ey = HD * sp;
  const ez = HD * cp;
  return (i, j) => {
    const dx = (i + 0.5 - s.w / 2) / HD / s.zoom;
    const v = (s.oy - j - 0.5) / HD / s.zoom;
    const dy = v * cp - sp;
    const dz = -v * sp - cp;
    let t = (zb - ez) / dz;
    let on = "back";
    if (dy < 0 && -ey / dy < t) {
      t = -ey / dy;
      on = "floor";
    }
    if (dx && hw / Math.abs(dx) < t) {
      t = hw / Math.abs(dx);
      on = "side";
    }
    for (let q = 0; q < roof.length; q++) {
      const [z0, z1, y] = roof[q];
      if (dy > 0) {
        const a = (y - ey) / dy;
        const z = ez + dz * a;
        if (a > 0 && a < t && z >= z0 && z < z1) {
          t = a;
          on = "under";
        }
      }
      // the face between this band and the higher one in front of it
      const next = roof[q + 1];
      if (!next) continue;
      const a = (z1 - ez) / dz;
      const yy = ey + dy * a;
      if (a > 0 && a < t && yy >= y && yy < next[2]) {
        t = a;
        on = "step";
      }
    }
    return { on, x: dx * t, y: ey + dy * t, z: ez + dz * t };
  };
}

/* Floor, walls and ceiling, dithered like the bowl. `paint(hit, i, j)` gives a surface's own light. */
function shell(room, s, shape, power, paint, lamps) {
  const P = draw(room);
  const at = lens(s, shape);
  const air = beams(lamps, s.w / 2, s.oy - 2, 0.36);
  let above = [];
  for (let j = 0; j < room.h; j++) {
    const row = [];
    for (let i = 0; i < room.w; i++) {
      const hit = at(i, j);
      P.dith(i, j, Math.max(0, Math.min(7.6, paint(hit, i, j) + air(i, j) * power * (hit.on === "floor" ? 0.6 : 0.8))));
      // where two surfaces meet there is an edge
      const old = above[i];
      const left = row[i - 1];
      if (old && old !== hit.on && !(old === "back" && hit.on === "side")) P.set(i, j, hit.on === "floor" ? 4 : hit.on === "under" ? 0 : 3);
      else if (left && left !== hit.on && (left === "side" || hit.on === "side") && left !== "floor" && hit.on !== "floor") P.set(i, j, 3);
      row.push(hit.on);
    }
    above = row;
  }
  return P;
}

/* Shapes in room units on the fine picture; `both` also puts them on the other side of the room.
   `floor(x, z)` says where their shadows can fall. */
function furnish(fine, s, shapes, power, floor, both = false) {
  const cam = { yaw: 0, pitch: s.tilt, d: HD, at: [0, 0, 0], f: (HD * s.zoom) / (s.w / 2) };
  const layer = shade(shapes, cam, { W: fine.w, H: fine.h, oy: s.oy * GS, pow: power, boards: floor });
  paintLayer(fine, layer);
  if (!both) return;
  const { x, w, h, steps, mask } = layer;
  const flip = { ...layer, x: fine.w - x - w, steps: new Uint8Array(w * h), mask: new Uint8Array(w * h) };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      flip.steps[j * w + i] = steps[j * w + w - 1 - i];
      flip.mask[j * w + i] = mask[j * w + w - 1 - i];
    }
  }
  paintLayer(fine, flip);
}

/* ---------- Library: the weight room ---------- */

const GATE = { half: 25, h: 42 };
/* The stands overhead, from below: each band is a row of seats, higher toward you. */
const underStands = (zb) => Array.from({ length: 16 }, (_, i) => [zb + i * 17, zb + (i + 1) * 17, 56 + i * 9]);

function weightRoom({ w, h, power, push }) {
  const s = underSeat({ w, h, tilt: 13, push });
  const shape = { hw: Math.max(57, w * 0.4), zb: -165, roof: underStands(-165) };
  const room = makePix(w, h);
  const lamps = lampsOf(s);
  const P = shell(
    room,
    s,
    shape,
    power,
    ({ on, x, y, z }) => {
      const deep = clamp01((z - shape.zb) / 200); // 0 at the gate, 1 by you
      if (on === "floor") {
        const spill = power * 3.4 * clamp01(1 - Math.abs(x) / (GATE.half + 4 + (z - shape.zb) * 0.16)) * clamp01(1 - (z - shape.zb) / 105);
        const mat = Math.abs(x) < 34 && z > -34 && z < 32;
        const edge = mat && (Math.abs(x) > 32.4 || z < -31 || z > 30);
        const tile = !mat && (Math.abs(((x + 1000) % 24) - 12) > 11.2 || Math.abs(((z + 1000) % 24) - 12) > 11);
        return (edge ? 4.6 : mat ? 2.2 : 1.3) + power * 3 * clamp01(1 - Math.hypot(x / 40, (z - 2) / 36)) + spill - (tile ? 0.8 : 0);
      }
      if (on === "back") return 1.5 + (y > GATE.h + 6 ? -0.5 : 0) + power * 0.9 * clamp01(1 - Math.abs(x) / 60);
      if (on === "side") return 1.1 + deep * 0.5 + (y < 6 ? -0.7 : 0) + (Math.abs(((z + 1000) % 34) - 17) > 16 ? 1.1 : 0);
      if (on === "step") return 2.6 - deep * 1.1;
      return 0.9 - deep * 0.5 + power * 1.1 * clamp01(1 - (z - shape.zb) / 70) * clamp01(1 - Math.abs(x) / 50);
    },
    lamps
  );
  // the gate: the platform itself, through the opening
  const [x0, y0] = project(s, -GATE.half, GATE.h, shape.zb).map(Math.round);
  const [x1, y1] = project(s, GATE.half, 0, shape.zb).map(Math.round);
  const gw = x1 - x0;
  const gh = y1 - y0;
  const out = makePix(gw, gh);
  drawRoom(out, { w: gw, h: gh, tilt: 20, yaw: 0, zoom: 0.36 * s.zoom, oy: gh - 6, closed: true }, { power: 1 });
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) P.set(x0 + i, y0 + j, Math.min(8, out.data[j * gw + i] + (j > gh * 0.45 ? 1 : 0)));
  P.rect(x0 - 2, y0 - 2, gw + 4, 2, 5);
  P.rect(x0 - 2, y0 - 2, gw + 4, 1, 7);
  for (const x of [x0 - 2, x1]) P.rect(x, y0, 2, gh, 5);
  lampHeads(P, lamps);

  const fine = makePix(w * GS, h * GS);
  upscale(fine, room);
  // a wall of dumbbells down each side, heaviest at the bottom
  const o = [];
  const wall = -shape.hw + 1;
  const from = shape.zb + 12;
  const to = 30;
  [[8, 18, 5], [25, 13, 4.2], [40, 8, 3.4]].forEach(([y, reach, r]) => {
    o.push(box(wall, y - 2, from, wall + reach, y, to, "paint"));
    for (let z = from + 7; z < to - 4; z += 14) {
      o.push(cyl([wall + reach - 4, y + r, z], [wall + reach + 0.5, y + r, z], r, "iron", { plate: "d" }));
    }
  });
  for (let z = from; z <= to; z += 45) o.push(box(wall, 0, z - 1, wall + 3, 48, z + 1, "paint"));
  furnish(fine, s, o, power, (x) => x < wall + 34, true);
  // the mat is left empty: what stands on it is the engine's (arenaEngine.js rackLayer)
  return { fine };
}

/* ---------- Profile: the locker room ---------- */

const LOCKER = { w: 15, h: 56, d: 13 };
function lockerRoom({ w, h, power, push }) {
  const s = underSeat({ w, h, tilt: 14, push });
  const hw = Math.max(53, w * 0.4);
  const zb = -100;
  const shape = { hw, zb, roof: [[zb, 400, 92]] };
  const room = makePix(w, h);
  const lamps = lampsOf(s);
  const P = shell(
    room,
    s,
    shape,
    power,
    ({ on, x, y, z }) => {
      if (on === "floor") {
        const tile = Math.abs(((x + 1008) % 16) - 8) > 7.4 || Math.abs(((z + 1000) % 16) - 8) > 7.2;
        return 1.5 + power * 4.2 * clamp01(1 - Math.hypot(x / 46, (z + 12) / 58)) ** 0.9 - (tile ? 1.1 : 0);
      }
      if (on === "under") return 0.5 + (Math.abs(((z + 1000) % 30) - 15) > 12 ? 1.5 : 0) + power * 0.7 * clamp01(1 - Math.abs(x) / 60);
      const band = y > LOCKER.h + 7 && y < LOCKER.h + 11;
      return (on === "back" ? 1.5 : 1.1) + (band ? 1.8 : 0) + power * 0.8 * clamp01(1 - Math.abs(x) / 70) * clamp01(1 - (y - 50) / 50);
    },
    lamps
  );
  lampHeads(P, lamps);

  const fine = makePix(w * GS, h * GS);
  upscale(fine, room);
  // down both sides, doors facing in
  const L = LOCKER;
  const side = [box(-hw, 0, zb, -hw + L.d, 3.5, 40, "paint"), box(-hw, L.h, zb, -hw + L.d + 0.6, L.h + 2, 40, "paint")];
  for (let z = zb + L.d + 1; z < 36; z += L.w) {
    const x = -hw + L.d;
    side.push(box(-hw, 3.5, z + 1, x, L.h, z + L.w - 1, z > -40 && z < 6 ? "iron" : "vinyl"), box(x, 26, z + 2, x + 1.2, 32, z + 3.4, "steel"));
    for (let v = 0; v < 3; v++) side.push(box(x, L.h - 8 - v * 3.2, z + 4, x + 0.5, L.h - 6.8 - v * 3.2, z + L.w - 4, "iron"));
  }
  furnish(fine, s, side, power, (x) => x < -hw + L.d + 12, true);
  // the back row: yours is in the middle, open
  const n = Math.floor((hw - L.d - L.w / 2) / L.w);
  const zf = zb + L.d;
  const half = (n + 0.5) * L.w;
  const back = [box(-half, 0, zb, half, 3.5, zf, "paint"), box(-half, L.h, zb, half, L.h + 2, zf + 0.6, "paint")];
  for (let i = -n; i <= n; i++) {
    const x = (i - 0.5) * L.w;
    if (!i) {
      back.push(
        box(x, 3.5, zb, x + L.w, L.h, zb + 1, "paint"), box(x, 3.5, zb, x + 0.8, L.h, zf, "paint"), box(x + L.w - 0.8, 3.5, zb, x + L.w, L.h, zf, "paint"),
        box(x, 39, zb, x + L.w, 40.4, zf - 1, "steel"), box(x - 1, 3.5, zf, x + 0.2, L.h, zf + 13, "paint"),
        cyl([0, 10.5, zf - 8], [0, 10.5, zf - 5.6], 6.2, "iron", { plate: "p" }), cyl([0, 8.6, zf - 4], [0, 8.6, zf - 2], 4.4, "iron", { plate: "p" })
      );
      continue;
    }
    back.push(box(x + 0.5, 3.5, zb, x + L.w - 0.5, L.h, zf, "vinyl"));
    const hand = i < 0 ? x + L.w - 3.4 : x + 2; // handles face your locker
    back.push(box(hand, 26, zf, hand + 1.4, 32, zf + 1.2, "steel"));
    for (let v = 0; v < 3; v++) back.push(box(x + 4, L.h - 8 - v * 3.2, zf, x + L.w - 4, L.h - 6.8 - v * 3.2, zf + 0.5, "iron"));
  }
  // the bench
  back.push(box(-29, 11, 6, 29, 13.4, 19, "vinyl"));
  for (const x of [-22, 22]) back.push(box(x - 1.2, 0, 11, x + 1.2, 11, 14, "paint"), box(x - 1.6, 0, 7, x + 1.6, 1.6, 18, "paint"));
  furnish(fine, s, back, power, (x, z) => z < zf + 14 || (z > -4 && z < 24 && Math.abs(x) < 40));
  return { fine, shelf: project(s, 0, 40.4, zf - 5).map((v) => Math.round(v * GS)) };
}

/* Neither room changes with your training, only what hangs in it: each is kept until the size changes. */
const BUILD = { library: weightRoom, profile: lockerRoom };
const built = {};
function kept(name, size) {
  const key = JSON.stringify(size);
  if (built[name]?.key !== key) built[name] = { key, ...BUILD[name](size) };
  const { fine, shelf } = built[name];
  return { fine: { ...fine, data: fine.data.slice() }, shelf };
}

function flag(P, x, y, on, label) {
  P.rect(x - 7, y, 15, 17, on ? 6 : 3);
  P.rect(x - 6, y + 1, 13, 14, on ? 2 : 1);
  P.rect(x - 6, y + 15, 13, 1, on ? 2 : 1);
  P.rect(x - 1, y + 14, 3, 3, 1);
  if (!label) return CROWN.forEach((row, b) => [...row].forEach((c, i) => c === "#" && P.set(x - 4 + i, y + 4 + b, on ? 8 : 4)));
  return P.text(label, x - (label.length * 4 - 1) / 2 + 0.5, y + 5, on ? 8 : 4);
}

/* What hangs in front of a room, in room pixels: the board, and Profile's two milestones beside it. 9 = nothing there. */
function hang(name, { w, h, lines, cells, earned }) {
  const s = underSeat({ w, h, tilt: 13 });
  const hung = makePix(w, h);
  hung.data.fill(9);
  hung.crown = board(hung, s, { l1: lines[0], l2: lines[1], cells });
  if (name === "profile") {
    const P = draw(hung);
    for (const [i, x] of [Math.round(w / 2) - 28, Math.round(w / 2) + 28].entries()) {
      for (const c of [x - 5, x + 5]) P.rect(c, 0, 1, Math.round(s.oy - 68), 3);
      flag(P, x, Math.round(s.oy - 68), earned[i + 1], ["100", "1K"][i]);
    }
  }
  return hung;
}

/** Put what hangs in a room (`drawHall(...).hung`) over a fine picture of it, from room row `from` down. `bare`: without the board's crown. */
export function hangOver(fine, hung, from = 0, bare = false, drop = 0) {
  const [x0, x1] = [Math.round(hung.w / 2) - 4, Math.round(hung.w / 2) + 4];
  for (let j = from * GS; j < fine.h; j++) {
    const row = ((j / GS) | 0) - drop;
    if (row < 0) continue;
    const crown = bare && row >= hung.crown && row < hung.crown + CROWN.length;
    for (let i = 0; i < fine.w; i++) {
      const col = (i / GS) | 0;
      const v = hung.data[row * hung.w + col];
      if (v !== 9 && !(crown && col >= x0 && col <= x1)) fine.data[j * fine.w + i] = v;
    }
  }
}

/* What a crown is about to cover: a `w` x `h` patch of the picture, to put back when someone takes the crown. */
function under(fine, x, y, w, h) {
  const px = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px[j * w + i] = fine.data[(y + j) * fine.w + x + i] ?? 0;
  return { x, y, w, h, px };
}

/**
 * A room as a fine picture (`w * GS` by `h * GS`).
 * - lines: [l1, l2] for the board; cells: the block's weeks (Library only)
 * - crowd: each week's workouts by day, oldest first, STAND_ROWS long; spot: { week, day, nth } the open workout, or null; workouts: all you have finished; weeks: your longest streak, from keepsakeWeeks (History)
 * - earned: [first workout, 100, 1K] (Profile): the crown on your shelf and the two banners
 * - push: 1 where the camera stands; less, a step of the way in (0 = BACK): the room alone, nothing hung in it
 * The picture's `crown` is the row the board's crown starts at (room pixels). `crowns` are the ones that can be picked up, { board, shelf }: where each is and what is behind it, in fine pixels. `heads` lists the lit fans' (your workouts') heads as [x, y] (2 x 2 fine pixels), for camera flashes and the cat; `cat` is where the cat sits (keepsakes.js), `bulbs` each strobe's first bulb.
 */
export function drawHall(name, { w, h, power = 1, lines, cells = null, crowd = [], spot = null, workouts = 0, weeks = 0, earned = [], push = 1 }) {
  let fine;
  const s = underSeat({ w, h, tilt: 13, push });
  let heads = [];
  let cat = null;
  let bulbs = [];
  const crowns = {};
  if (name === "history") {
    const room = makePix(w, h);
    const { fans, lamps, rim } = stands(room, s, { power, crowd, spot, house: houseFull(workouts), weeks });
    fine = makePix(w * GS, h * GS);
    upscale(fine, room);
    const P = draw(fine);
    if (weeks > 0) {
      const wall = (x) => rim(x / GS) * GS;
      cat = drawKeepsakes(fine, { weeks, rim: wall, deck: (x) => wall(x) - 30, posts: lamps.map((l) => ({ x: l.x * GS, y: (l.y - 4) * GS })) });
    }
    if (weeks >= LIGHTS) bulbs = lamps.map((l) => [(l.x - 2) * GS, (l.y - 3) * GS]);
    const full = houseFull(workouts) >= 1;
    heads = fans.map((f) => fan(P, f, full)).filter(Boolean);
    if (full) drawConfetti(fine);
  } else {
    const had = kept(name, { w, h, power, push });
    fine = had.fine;
    if (earned[0] && had.shelf) {
      // your crown, on the shelf of your locker
      const P = draw(fine);
      const [x, y] = had.shelf;
      crowns.shelf = under(fine, x - 4, y - CROWN.length, CROWN[0].length, CROWN.length);
      CROWN.forEach((r, b) => [...r].forEach((c, i) => c === "#" && P.set(x - 4 + i, y - CROWN.length + b, 8)));
    }
  }
  if (push < 1) return fine;
  // the board hangs in front of everything, and stays put while the camera moves
  fine.hung = hang(name, { w, h, lines, cells, earned });
  fine.crown = fine.hung.crown;
  crowns.board = under(fine, (Math.round(w / 2) - 4) * GS, fine.crown * GS, CROWN[0].length * GS, CROWN.length * GS);
  fine.crowns = crowns;
  if (name !== "library") hangOver(fine, fine.hung); // the engine hangs the weight room's, over what stands on its mat
  fine.heads = heads;
  fine.cat = cat;
  fine.bulbs = bulbs;
  return fine;
}
