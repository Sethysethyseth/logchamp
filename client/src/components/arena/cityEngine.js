/* The login screen's picture: the arena with its roof off, the city around it
 * (room/city.js). One canvas, three things it can do:
 *
 * - arrive(from): the crown flies from where the loader left it (or drops in
 *   from above) onto the scoreboard, and the lights come on: towers, board, then
 *   the city's windows from the arena outward.
 * - walk(o): signed in, so the camera goes down into the bowl and stops exactly
 *   on Home's seat (room.js `seat("home")`), while Home's sheet rises under it.
 * - rest: a few windows go on and off every WINK_MS. No frame loop.
 *
 * At rest the crown on the board is the page's (LoginCity.jsx), so it can be
 * picked up; `onCrown` says where it stands. Thrown hard enough it reaches the
 * moon: `hitMoon()` is the bang, and `jet()` draws its jetpack on the way home
 * once the moon is in two. The board says so until `touchdown()`. A new login
 * screen has a whole moon.
 *
 * Its pixel grid is Home's own (same size, same rows), so the walk ends on the
 * picture the stage is already showing. Reduced motion: lit from the first
 * frame, nothing moves. Colours: the arena's nine steps, no literals.
 */
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { arenaSize } from "../../lib/arenaSheet.js";
import { readAccent } from "./accent.js";
import { CROWN as BRAND } from "../motion/crownIntroEngine.js";
import { clamp, ground, hash, moon, moonAt, pen, rimLine, sky, skyline } from "./room/city.js";
import { BAY, blit, makePix, rampFor } from "./room/pix.js";
import { boardOver, drawRoof, drawRoom, glide, GS, project, seat, upscale } from "./room/room.js";

/* In ms from the start: the crown lands, then the lights need this long. */
const FLY_MS = 700;
const DROP_MS = 480;
const LIGHTS_MS = 1300;
const WINK_MS = 1400;
const STALL_MS = 50; // the most one frame may move the clock
/* The walk: camera from 60 to WALK_MS, the sheet rises over the last part. */
const WALK_MS = 1150;
const SHEET_AT = 700;
const SHEET_MS = 480;

const OUT = { tilt: 27, zoom: 0.4, hang: 29 }; // the seat outside; `hang` = the board above the platform's row
const HOME_HANG = 64; // arenaEngine HANG.home
const CROWN_ROWS = 6;
const BRAND_W = BRAND[0].length;
const BRAND_H = BRAND.length;
/* The bang, in ms from the hit. */
const CRACK_AT = 90;
const CRACK_MS = 420;
const RING_MS = 620;
const SHAKE_MS = 360;
const STORM_AT = 120;
/* The scoreboard once the moon is in two, until the crown is back on it; static takes it back to the name. */
const STORM = { l1: "MOON", l2: "STORMED" };
const STATIC_MS = 620;
const BOWL_W = 208 * OUT.zoom; // room pixels the bowl covers; only a wider screen sees the streets

const mix = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const outCubic = (t) => 1 - (1 - t) ** 3;

let moonHits = 0; // shared: the walk into the arena shows the same moon

export function createCity(canvas, { onCrown } = {}) {
  const G = canvas.getContext("2d");
  let ramp = rampFor(readAccent());
  let W = 0;
  let H = 0;
  let px = 4; // css px per room pixel
  let y0 = 0; // css px of the canvas's first row (0 or a little above the screen)
  let oy = 80; // the platform's row, from outside
  let room;
  let bare;
  let fine;
  let back;
  let img;
  let backKey = "";
  let bareKey = "";
  let mode = "wait"; // wait | arrive | walk
  let clock = 0; // ms into the move; a stall (Home mounting) pauses it, so nothing is skipped
  let last = 0;
  let from = null; // the crown's start: { x, y, w } centre and width, css px
  let landMs = DROP_MS;
  let trip = null;
  let raf = 0;
  let wink = 0;
  let dead = false;
  let crownKey = "";
  let crownW = 62; // css px, as it stands on the board
  if (onCrown) moonHits = 0;
  let moonSpot = null;
  let storm = false; // the board says MOON STORMED
  let snow = null; // ms into the static, after the crown hit the board
  let bang = null; // { t, spot, broke }: the hit being played
  let jet = null; // the crown on its way home: { x, y, scale, tilt, lit } in css px
  let bits = []; // { x, y, vx, vy, g, t, life, size, top }: fine pixels and seconds

  /** The stage's bottom edge on Home, in css px, before Home is there to be measured. */
  const homeEdge = () => (window.innerHeight * arenaSize({ pathname: "/" }).svh) / 100;

  /** `cardTop`: where the form starts, in css px. `roomPx`: the full view's height (--arena-room-h). */
  function layout({ cardTop, roomPx }) {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    px = vw < 720 ? 4 : Math.max(2, Math.round(roomPx / 190)); // arenaEngine resize
    const edge = homeEdge() % px;
    y0 = edge ? edge - px : 0;
    const w = Math.max(40, Math.round(vw / px));
    const h = Math.ceil((vh - y0) / px);
    if (w !== W || h !== H) {
      W = w;
      H = h;
      canvas.width = W * GS;
      canvas.height = H * GS;
      canvas.style.top = `${y0}px`;
      canvas.style.height = `${H * px}px`;
      room = makePix(W, H);
      bare = makePix(W, H);
      fine = makePix(W * GS, H * GS);
      back = makePix(W * GS, H * GS);
      img = G.createImageData(W * GS, H * GS);
      backKey = "";
      bareKey = "";
    }
    const sky = Math.floor((cardTop - y0) / px); // rows above the form
    oy = Math.max(50, sky - (sky < 96 ? 14 : 21)); // a short screen hides more of the near stands, not the sky
    kick();
  }

  const outside = () => ({ w: W, h: H, tilt: OUT.tilt, yaw: 0, zoom: OUT.zoom, oy, closed: true });

  /** Css px per cell of the crown at rest: two fifths of the board's width, less where the sky is short. */
  const crownCell = (top) => clamp(Math.floor(((top - 6) / BRAND_H) * 2) / 2, 1.5, Math.max(2, px - 1.5));
  /* The crown standing on the board, from the board's rectangle: middle, top and width in css px. */
  function crownBox(rect) {
    const foot = y0 + (rect[1] + CROWN_ROWS + 1) * px;
    const cell = crownCell(foot);
    return { x: Math.round(W / 2) * px, y: foot - cell * BRAND_H, w: cell * BRAND_W };
  }

  /* How far the last hit has got into the moon. */
  function moonState() {
    if (!bang?.broke) return { hits: moonHits, k: 1, hot: false };
    return { hits: moonHits, k: Math.round(outCubic(seg(bang.t, CRACK_AT, CRACK_AT + CRACK_MS)) * 12) / 12, hot: bang.t < CRACK_AT };
  }

  /* Night sky and skyline on ground row `base`; kept until a light changes. */
  function cityPic(base, lit, slice) {
    const step = Math.round(lit * 40) / 40;
    const hurt = moonState();
    const key = `${base}|${step}|${slice}|${hurt.hits}|${hurt.k}|${hurt.hot}`;
    if (key === backKey) return;
    backKey = key;
    sky(back, base, { lit: step, twinkle: slice });
    moonSpot = moonAt(back.w, base);
    moonSpot.low = base < moonSpot.y + moonSpot.r + 36; // hardly any sky: it is behind the towers
    moon(back, moonSpot, hurt);
    if (W > BOWL_W) ground(back, base, { lit: step });
    const reach = W * GS * 0.62;
    skyline(back, base, {
      wave: (x, y, r) =>
        Math.hypot(x - W, (y - base) * 0.8) / reach < step * 1.35 - r * 0.25 && Math.abs(Math.sin(x * 9.1 + y * 3.7 + slice)) > 0.012,
    });
  }

  /* The bowl from seat `st`; `city` 0..1 is how much of the city still shows over its rim. Returns the board's rectangle. */
  function bowl(st, { hang, power, towers, board, crown = true, city, lit = 1, slice = 0, roof = false }) {
    const rect = drawRoom(room, st, { power, towers, board: { w: 38, y: Math.round(st.oy - hang), ...board } });
    if (!crown) {
      // the board still waits for its crown
      const key = JSON.stringify([st, power, towers]);
      if (key !== bareKey) drawRoom(bare, st, { power, towers });
      bareKey = key;
      const a = Math.max(0, rect[1]) * W;
      const b = Math.max(0, rect[1] + CROWN_ROWS) * W;
      room.data.set(bare.data.subarray(a, b), a);
    }
    if (roof) drawRoof(room, st);
    upscale(fine, room);
    if (city <= 0) return rect;
    const w = fine.w;
    const rim = rimLine(w, st);
    cityPic(Math.round(project(st, 0, 0, -86)[1] * GS + 6), lit, slice);
    for (let x = 0; x < w; x++) {
      const end = Math.min(fine.h, rim[x]);
      for (let y = 0; y < end; y++) if (city >= 1 || BAY[(y & 3) * 4 + (x & 3)] < city) fine.data[y * w + x] = back.data[y * w + x];
    }
    boardOver(fine, room, [rect[0], rect[1] + CROWN_ROWS, rect[2], rect[3]]);
    if (crown) pen(fine).crown(W + 1, rect[1] * GS, GS);
    return rect;
  }

  /* Hold the picture back toward black, dithered. */
  function dim(k) {
    if (k >= 1) return;
    const { data, w, h } = fine;
    for (let y = 0, q = 0; y < h; y++) {
      for (let x = 0; x < w; x++, q++) {
        const v = data[q] * k;
        const lo = v | 0;
        data[q] = v - lo > BAY[(y & 3) * 4 + (x & 3)] ? lo + 1 : lo;
      }
    }
  }

  /* Everything that flies: the crown's trail and what the moon loses. */
  function drawBits(dt) {
    const P = pen(fine);
    bits = bits.filter((b) => (b.t += dt) < b.life);
    for (const b of bits) {
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const left = 1 - b.t / b.life;
      const s = left < 0.35 && b.size > 1 ? b.size - 1 : b.size;
      P.rect(b.x - s / 2, b.y - s / 2, s, s, Math.max(2, Math.round(b.top * Math.min(1, left * 1.7))));
    }
  }

  /* The jetpack, behind the crown: a tank either side, and fire. In the crown's own cells. */
  function drawJet(slow) {
    const P = pen(fine);
    const k = GS / px;
    const z = (crownW / BRAND_W) * jet.scale * k;
    const cx = jet.x * k;
    const cy = (jet.y - y0) * k;
    const box = (x, y, w, h, v) => P.rect(Math.round(x), Math.round(y), Math.max(1, Math.round(w * z)), Math.max(1, Math.round(h * z)), v);
    const flick = Math.floor(slow / 50) % 3;
    for (const q of [-1, 1]) {
      const x = cx + q * 13 * z;
      const y = cy - 5 * z + q * jet.tilt * 13 * z;
      box(x - 4 * z, y - 3 * z, 8, 17, 0);
      box(x - 3 * z, y, 6, 11, 5);
      box(x - 3 * z, y, 1.5, 11, 8);
      box(x - 2 * z, y - 2 * z, 4, 2, 7);
      box(x - 3 * z, y + 4 * z, 6, 1.5, 3);
      box(x - 2 * z, y + 11 * z, 4, 2, 4);
      if (!jet.lit) continue;
      box(x - 2 * z, y + 13 * z, 4, 4 + flick, 8);
      box(x - 1 * z, y + (17 + flick) * z, 2, 3 + (2 - flick) * 1.5, 6);
    }
  }

  function drawBang() {
    const { t, spot, broke } = bang;
    const P = pen(fine);
    if (!broke) {
      // no moon left to hit: a glint, far out
      const n = Math.round(Math.sin(seg(t, 0, 420) * Math.PI) * 9);
      if (n) {
        P.rect(spot.x - n, spot.y, n * 2 + 1, 1, 8);
        P.rect(spot.x, spot.y - n, 1, n * 2 + 1, 8);
        P.rect(spot.x - 1, spot.y - 1, 3, 3, 8);
      }
      return;
    }
    if (t < 70) for (let q = 0; q < fine.data.length; q++) fine.data[q] = Math.min(8, fine.data[q] + 2);
    if (t < 170) {
      const R = spot.r * mix(0.7, 1.9, outCubic(t / 170));
      for (let j = -Math.ceil(R); j <= R; j++) {
        for (let i = -Math.ceil(R); i <= R; i++) {
          // a ragged star, not a ball
          const a = Math.atan2(j, i);
          if (Math.hypot(i, j) < R * (0.72 + 0.28 * Math.sin(a * 7 + 1) * Math.cos(a * 3))) P.set(spot.x + i, spot.y + j, 8);
        }
      }
    }
    // two pixel rings, thinning out as they go
    for (const [from, wide] of [[0, 5.6], [110, 3.8]]) {
      const f = seg(t, from, from + RING_MS);
      if (f <= 0 || f >= 1) continue;
      const R = spot.r * mix(0.9, wide, outCubic(f));
      const n = Math.ceil(R * 6.3);
      for (let q = 0; q < n; q++) {
        if (BAY[(q * 7) & 15] < f * 1.1 - 0.1) continue;
        const a = (q / n) * Math.PI * 2;
        const x = Math.round(spot.x + Math.cos(a) * R);
        const y = Math.round(spot.y + Math.sin(a) * R);
        P.rect(x, y, f < 0.4 ? 2 : 1, f < 0.4 ? 2 : 1, f < 0.35 ? 8 : f < 0.65 ? 6 : 4);
      }
    }
  }

  function shake() {
    const t = bang?.broke ? bang.t : SHAKE_MS;
    const f = 1 - seg(t, 0, SHAKE_MS);
    const step = Math.floor(t / 36);
    const n = Math.round(f * 3) * 2;
    canvas.style.transform = n ? `translate(${step % 2 ? n : -n}px, ${step % 3 ? -n / 2 : n}px)` : "";
  }

  /* The board's picture breaking up: rows torn sideways, and snow that thins out over what comes next. */
  function drawStatic([x0, , x1, y1]) {
    const step = Math.floor(snow / 45);
    const f = snow / STATIC_MS;
    const much = f < 0.45 ? 0.35 + f * 1.4 : (1 - f) * 1.5;
    const left = (x0 + 1) * GS;
    const wide = (x1 - x0 - 2) * GS;
    const row = new Uint8Array(wide);
    for (let y = (y1 - 16) * GS; y < (y1 - 1) * GS; y++) {
      const q = y * fine.w + left;
      const torn = hash((y / 3) | 0, step) < much * 0.8 ? Math.round((hash(step, (y / 3) | 0) - 0.5) * 14 * much) : 0;
      for (let i = 0; i < wide; i++) row[i] = fine.data[q + ((i + torn + wide) % wide)];
      for (let i = 0; i < wide; i++) {
        const n = hash(i * 1.7 + step * 31, y * 2.3 + step * 7);
        fine.data[q + i] = n < much * 0.75 ? Math.floor((n / (much * 0.75)) * 8.99) : row[i];
      }
    }
  }

  function drawArrive(t, slice) {
    const lit = seg(t, landMs, landMs + LIGHTS_MS);
    const landed = t >= landMs;
    const after = t - landMs;
    const says = storm ? !bang || bang.t > STORM_AT : snow != null && snow < STATIC_MS * 0.35;
    const rect = bowl(outside(), {
      hang: OUT.hang,
      power: Math.round((0.1 + 0.9 * outCubic(lit)) * 50) / 50,
      towers: [landed ? 1 : 0, after > 200 ? 1 : 0],
      board: says ? STORM : { l1: after > 300 ? "LOG" : "", l2: after > 460 ? "CHAMP" : "" },
      crown: false,
      city: 1,
      lit,
      slice,
    });
    if (snow != null) drawStatic(rect);
    dim(seg(t, 0, landMs) * 0.7 + seg(after, 0, 220) * 0.3);
    const P = pen(fine);
    const k = GS / px; // fine pixels per css px
    const at = crownBox(rect);
    if (landed) {
      if (after < 140) P.rect((at.x - at.w / 2 - 8) * k, (rect[1] + CROWN_ROWS + 1) * GS, (at.w + 16) * k, 1, 8);
      const key = `${at.x}|${at.y}|${at.w}`;
      if (key !== crownKey) onCrown?.(at);
      crownW = at.w;
      crownKey = key;
      return;
    }
    const f = glide(seg(t, 0, landMs));
    const z = (mix(from.w ?? at.w, at.w, f) * k) / BRAND_W;
    P.art(BRAND, mix(from.x, at.x, f) * k, mix((from.y - y0) * k - (z * BRAND_H) / 2, (at.y - y0) * k, f) - Math.sin(f * Math.PI) * 18, z, 7);
  }

  function drawWalk(t, slice) {
    const f = glide(seg(t, 60, WALK_MS - 60));
    const a = outside();
    const edge = trip.edge ?? homeEdge();
    const b = { ...seat("home", { w: W, h: H }), oy: Math.round((edge - y0) / px) - 28 };
    const st = { ...a, tilt: mix(a.tilt, b.tilt, f), zoom: mix(a.zoom, b.zoom, f), oy: mix(a.oy, b.oy, f) };
    const small = f > 0.62; // Home's board has its own little crown
    const rect = bowl(st, {
      hang: mix(OUT.hang, HOME_HANG, f),
      crown: small,
      power: 1,
      towers: [1, 1],
      board: f < 0.45 ? { l1: "LOG", l2: "CHAMP" } : { l1: "", l2: "" }, // Home fills it in
      city: 1 - seg(f, 0.5, 0.95),
      roof: f > 0.9,
      slice,
    });
    if (small) return;
    const k = GS / px;
    const z = (mix(crownBox(rect).w, (9 * GS) / k, f / 0.62) * k) / BRAND_W;
    pen(fine).art(BRAND, Math.round(W / 2) * GS + f / 0.62, (rect[1] + CROWN_ROWS + 1) * GS - z * BRAND_H, z, 7);
  }

  function frame(now) {
    raf = 0;
    if (dead || !W) return;
    const calm = prefersReducedMotion();
    const dt = Math.min(STALL_MS, Math.max(0, now - last));
    clock += dt;
    last = now;
    if (bang) bang.t += dt;
    if (snow != null) snow = snow + dt < STATIC_MS ? snow + dt : null;
    const t = calm && mode !== "walk" ? 1e6 : clock;
    const slice = calm ? 0 : Math.floor(now / WINK_MS);
    let going = false;
    const wait = WINK_MS - (now % WINK_MS) + 20;
    if (mode === "wait" && !calm) {
      fine.data.fill(0);
    } else if (mode === "walk") {
      trip.edge = trip.measure() ?? trip.edge;
      drawWalk(t, slice);
      const rise = outCubic(seg(t, SHEET_AT, SHEET_AT + SHEET_MS));
      going = t < Math.max(WALK_MS, SHEET_AT + SHEET_MS);
      trip.onSheet(rise, trip.edge);
    } else {
      drawArrive(t, slice);
      if (bang) drawBang();
      if (bits.length) drawBits(dt / 1000);
      if (jet) drawJet(now);
      shake();
      going = t < landMs + LIGHTS_MS + 60 || Boolean(jet) || snow != null || bits.length > 0 || Boolean(bang && bang.t < SHAKE_MS + RING_MS);
      if (!going) bang = null;
    }
    blit(fine, img, ramp);
    G.putImageData(img, 0, 0);
    window.clearTimeout(wink);
    if (going) raf = window.requestAnimationFrame(frame);
    else if (mode === "walk") trip.onDone();
    else if (mode === "arrive" && !calm) wink = window.setTimeout(() => !document.hidden && kick(), wait);
  }

  function kick() {
    if (!raf && !dead) raf = window.requestAnimationFrame(frame);
  }
  const onShow = () => !document.hidden && kick();
  document.addEventListener("visibilitychange", onShow);

  return {
    layout,
    /** The crown comes in: from a box on screen ({ x, y, w }: centre and width in css px), or from above. */
    arrive(box) {
      from = box || { x: document.documentElement.clientWidth / 2, y: -40 };
      landMs = box ? FLY_MS : DROP_MS;
      mode = "arrive";
      clock = 0;
      last = performance.now();
      window.cancelAnimationFrame(raf);
      frame(last); // now, so whatever drew the crown until here can go
    },
    /**
     * Into the arena. The first frame is drawn before this returns.
     * - measure(): Home's stage edge in css px once it is up, else null
     * - onSheet(rise 0..1, edge): where the sheet should be; edge is null until Home has measured
     */
    walk(o) {
      trip = { edge: null, ...o };
      mode = "walk";
      clock = 0;
      last = performance.now();
      window.cancelAnimationFrame(raf);
      frame(last);
    },
    /** Where a crown can fly to: the moon's middle and width in css px, or null while it is not up (or out of sight). */
    moon() {
      if (mode !== "arrive" || !moonSpot || clock < landMs + LIGHTS_MS * 0.5) return null;
      if (moonSpot.low) return null;
      const k = px / GS;
      // `open`: it is in two already, so a crown goes through
      return { x: moonSpot.x * k, y: y0 + moonSpot.y * k, w: moonSpot.r * 2 * k, open: moonHits >= 3 };
    },
    /** A puff behind the flying crown, at a spot in css px. */
    trail(x, y) {
      const k = GS / px;
      for (let i = 0; i < 2; i++) {
        const j = () => (Math.random() - 0.5) * 6;
        bits.push({ x: x * k + j(), y: (y - y0) * k + j(), vx: j(), vy: 8 + j(), g: 30, t: 0, life: 0.3 + Math.random() * 0.3, size: 2, top: 8 });
      }
      kick();
    },
    /** The crown is standing on the board again. */
    touchdown() {
      if (!storm) return;
      storm = false;
      snow = 0;
      kick();
    },
    /** The crown on its jetpack, at `p` (moonshot.js jetHomeAt); null = it has just touched down. */
    jet(p) {
      const k = GS / px;
      const j = (n) => (Math.random() - 0.5) * n;
      if (p?.lit) {
        const z = (crownW / BRAND_W) * p.scale;
        for (const q of [-1, 1]) {
          bits.push({ x: (p.x + q * 13 * z) * k + j(3), y: (p.y + 15 * z - y0) * k, vx: j(16), vy: 40 + j(20), g: -20, t: 0, life: 0.25 + Math.random() * 0.45, size: p.scale > 0.5 ? 2 : 1, top: 7 });
        }
      }
      if (!p && jet) {
        // dust off the board, both ways
        for (let i = 0; i < 18; i++) {
          const q = i % 2 ? 1 : -1;
          bits.push({ x: jet.x * k + q * (8 + Math.random() * 10), y: (jet.y - y0 + crownW * 0.32) * k, vx: q * (20 + Math.random() * 60), vy: -8 - Math.random() * 14, g: 40, t: 0, life: 0.3 + Math.random() * 0.4, size: 2, top: 7 });
        }
      }
      jet = p;
      kick();
    },
    /** The crown has reached the moon. */
    hitMoon() {
      if (!moonSpot) return;
      const broke = moonHits < 3;
      bang = { t: 0, spot: moonSpot, broke };
      if (moonHits >= 2) storm = true;
      if (broke) {
        moonHits += 1;
        const n = [46, 60, 96][moonHits - 1];
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const far = moonSpot.r * Math.random() * 0.8;
          const v = 24 + Math.random() ** 2 * 170;
          const chunk = i % 6 === 0; // these fall back over the city
          bits.push({
            x: moonSpot.x + Math.cos(a) * far,
            y: moonSpot.y + Math.sin(a) * far,
            vx: Math.cos(a) * v * (chunk ? 0.6 : 1),
            vy: Math.sin(a) * v * (chunk ? 0.6 : 1) - (chunk ? 26 : 0),
            g: chunk ? 120 : 22,
            t: 0,
            life: (chunk ? 1.3 : 0.5) + Math.random() * 0.7,
            size: chunk ? 3 : 1 + (i % 2),
            top: i % 3 ? 7 : 8,
          });
        }
      }
      kick();
    },
    recolor() {
      ramp = rampFor(readAccent());
      kick();
    },
    destroy() {
      dead = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(wink);
      document.removeEventListener("visibilitychange", onShow);
    },
  };
}
