/* Arena view - the stage. Four rooms, each one full view wide: the bowl (Home and
 * Analytics, one 3D arena seen from two seats; room/), then History's stands,
 * Library's weight room and Profile's locker room (room/halls.js). The camera
 * stands where the current route is. Look of record:
 * docs/design/mocks/ui-refresh/ and tabs-3d/.
 *
 * - Home and Analytics are the same room, so going between them is a camera
 *   move (`fly`): the wide shot moves down to the platform. Bowl to hall, and
 *   hall to hall, is `dip`: the lights go down on one place and come up on the
 *   next while the camera pushes in (camera-moves/). The board stays lit and
 *   still. Every step is drawn from where the camera is, never stretched.
 * - The platform is always empty at Home, during a workout too. On Analytics
 *   it holds what the view is about (`stand`): the picked lift's gear, the two
 *   figures on their board, or a stack of plates per planned lift.
 * - The gear lands where you can see it: picked while the page is scrolled
 *   past the stage, it waits and lands when you scroll back up.
 * - The canvas is always the full-view frame, its floor a fixed distance above
 *   the bottom edge. The stage element rides the sheet's edge.
 * - The strip: the bowl cut close to the scoreboard. The rail: the balcony
 *   front (hall.js, 11 rows).
 * - Colours: nine steps mixed from --color-interactive at runtime, so every
 *   palette (and a custom one) relights the same rooms. No literals.
 * - Cost: nothing runs at rest. A frame loop exists only while something
 *   moves; a clock redraws once a second. The room, the halls and the gear are
 *   kept, so a new clock face or a flash never re-renders them; the halls not
 *   on screen are drawn in idle time, their steps of the way in by a worker. Rows of the bowl above the visible stage
 *   are not drawn. Hidden tab or covered stage = no drawing at all.
 * - Reduced motion: camera, zoom and landings cut, nothing flickers.
 */

import { banners, boardFace, hallLines, railFace } from "../../lib/arenaBoards.js";
import { ARENA_RAIL_ROWS, ARENA_ZOOM, zoomView } from "../../lib/arenaSheet.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { readAccent } from "./accent.js";
import { drawRail } from "./hall.js";
import { BODY_H, BODY_W, drawBody, MUSCLE_KEYS, shadow } from "./room/body.js";
import { gearLayer, paintLayer, planLayer } from "./room/gear.js";
import { CAT_BOX, makeCat } from "./room/cat.js";
import { BACK, drawHall, hangOver, underSeat } from "./room/halls.js";
import { keepsakeWeeks } from "./room/keepsakes.js";
import { BAY, blit, CROWN, makePix, rampFor } from "./room/pix.js";
import { blendSeat, boardOver, drawRoof, drawRoom, glide, GS, project, seat, upscale } from "./room/room.js";

/* The halls, in tab order. */
const HALLS = ["history", "library", "profile"];
const FACE_MS = 4200;
const ZOOM_MS = 520;
/** How long the Log cheers. */
export const CHEER_MS = 2600;
/* The house lights over a workout just saved: past full (1), as far as the platform's colours go. */
const SAVED_POWER = 1.6;
const RAIN_MS = 3200;
const BLINK_MS = 3400;
const BLINK_SHUT_MS = 150;
/* Tab to tab: the lights go down on one place, then up on the next. */
const DIP_MS = 250;
const RISE_MS = 350;
/* On a swipe the places change over at this share of the way. */
const DIP_AT = 0.42;
/* How much light is left at the bottom. */
const DIP_LOW = 0.22;
/* The way in is this many steps, each drawn whole. */
const STEPS = 12;
/* Home to Analytics and back: down to the platform, up to the stands. */
const FLY_IN_MS = 720;
const FLY_OUT_MS = 560;
const LAND_MS = 1050;
/* A tap on what stands on the platform: one rep of the lift, then a glint runs across it. */
const REP_MS = 1500;
const GLINT_FROM = 0.72;
/* The platform's gear is smoothed once it has been still this long. */
const TURN_REST_MS = 140;

/* The scoreboard hangs this far above the platform's row, per seat. */
const HANG = { home: 64, analytics: 68.5 };
/* The board's crown starts this many rows above it (room.js drawRoom). */
const CROWN_UP = 9;
/* The muscle board standing on the platform, in fine pixels: its width, and what shows around the figures. */
const MUSCLE_BOARD_W = 122;
const MUSCLE_BOARD_PAD = 4;

/* The Log, front row of the stands: LogChamp's namesake. Thirds of a room pixel up close. */
const LOG = ["..#..#..#..", "..#######..", ".ooooooooo.", "obbbbbbbbbo", "obbwbbbwbbo", "obbbbbbbbbo", "obbbmmmbbbo", "obsbbbbbsbo", "obbbbbbbbbo", ".ooooooooo.", "..d.....d.."];
const LOG_INK = { "#": 8, o: 4, b: 6, w: 8, m: 1, s: 5, d: 4 };
const bend = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
/* His seat in the bowl (room.js marks the same spot). */
const LOG_SEAT = [50 * bend(Math.cos(Math.PI * 1.72)), 12, 39 * bend(Math.sin(Math.PI * 1.72))];

const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const outCubic = (p) => 1 - Math.pow(1 - p, 3);
const inBowl = (place) => place === "home" || place === "analytics";
/* The room a place is in: "bowl", or the hall's own name. */
const roomOf = (place) => (inBowl(place) ? "bowl" : place);

/* Every shade of the picture with the lights at q / 32, in the grain the rooms are drawn with. */
const LOW = Array.from({ length: 33 }, (_, q) =>
  Uint8Array.from({ length: 16 * 9 }, (__, i) => {
    const v = ((i % 9) * q) / 32;
    const lo = Math.floor(v);
    return v - lo > BAY[Math.floor(i / 9)] ? lo + 1 : lo;
  })
);
/* `src` into `dst` with the lights at `light` 0..1, from room row `from` down. */
function dim(dst, src, light, from) {
  const table = LOW[Math.round(clamp(light, 0, 1) * 32)];
  for (let y = from * GS; y < dst.h; y += 1) {
    const row = ((y >> 1) & 3) * 36;
    for (let i = y * dst.w, x = 0; x < dst.w; x += 1, i += 1) dst.data[i] = table[row + ((x >> 1) & 3) * 9 + src.data[i]];
  }
}

export function createArena(canvas, strip) {
  const G = canvas.getContext("2d");
  const stripG = strip ? strip.getContext("2d") : null;
  const bowlCanvas = document.createElement("canvas");
  const bowlG = bowlCanvas.getContext("2d");
  let RAMP = null; // packed words for blit
  let INK = []; // the same nine colours as css strings
  let W = 100;
  let H = 80;
  let SH = 30;
  let foldMode = "strip"; // "strip" | "rail" - what the folded canvas draws
  let raf = 0;
  let clock = 0;
  let cycle = 0;
  let lastT = 0;
  let stripSig = "";
  let dead = false;
  let blink = 0;
  let rest = 0;
  let trim = 0;
  let idle = 0; // a hall waiting to be drawn in idle time
  let inkVersion = 0;
  const halls = {}; // name -> { key, size, pic, canvas, img, ink }
  const pics = { room: null, base: null, fine: null, img: null, roomKey: "", rect: null, strip: null, stripImg: null };
  const hit = { map: null, on: false };
  const bodies = { key: "", layer: null };
  const views = {}; // name -> { key, pics }: the steps of the way into a hall
  const crew = { worker: null, off: typeof Worker === "undefined", job: null }; // who draws them
  const cam = { at: "bowl", ready: false }; // the room on screen
  /* phase: "down" | "up" | "held" (by a finger) | "" at rest. `light` is how lit the room is, `push` how far in the camera is: 1 = there, 0 = BACK (room/halls.js). */
  const dip = { phase: "", light: 1, push: 1, t: 0, dur: 0, from: { light: 1, push: 1 } };
  const fly = { f: 0, from: 0, to: 0, t0: 0, dur: 0 }; // 0 = Home's seat, 1 = Analytics'
  const rep = { on: false, t0: 0, t: 0 }; // the platform's gear doing its rep after a tap
  const cat = makeCat(); // History's: a backflip after a tap, trouble when it is picked up
  let stood = null; // s.stand, but the old one until the platform is out of sight (Analytics opens on Strength next time)
  let standing = null; // the layer on the platform now, for a tap to find
  const land = { key: "", t: 1, t0: 0, on: false, held: false }; // the platform's gear dropping in; held = waiting to be seen
  const mat = { key: "", t: 1, t0: 0 }; // the same for the weight room's mat
  const zoom = { z: 1, from: 1, to: 1, t0: 0, dur: 0, focus: { x: 50, y: 40 } };
  const ease = { power: 0.35, wide: 0, stir: 0 };
  const s = {
    place: "home",
    scrub: null, // { place, t } while a sideways drag holds the camera between two places
    facet: null, // route facet for place faces: home | analytics | history | library | profile | null
    live: null, // { startedAtMs, sets, name?, block?: { done, total } }
    rest: null, // { startedAtMs, durationMs }
    week: { days: [0, 0, 0, 0, 0, 0, 0], sets: 0, workouts: 0 },
    savedUntil: 0,
    savedName: "",
    flashUntil: 0,
    covered: false,
    strip: false,
    egg: 0, // the Log's cheer started (ms)
    rain: 0, // five crown taps (ms)
    crownAway: "", // "board" | "shelf": the crown someone has in hand or in the air
    rainTop: 0, // canvas rows above the screen when the rain started
    holding: false, // a Start button is held on Home
    towerAt: [0, 0], // a workout start lights the towers one at a time
    workoutsKnown: false, // the workouts have loaded
    blockKnown: false, // so has whether a block is running
    stoodAt: 0, // when s.stand last changed
    homeFaces: null, // [[line1, line2], ...] Home's week faces (arenaBoards.weekFaces); null = sets / workouts
    rack: null, // what stands on the weight room's mat, shaped like `stand`; null = a loaded bar on the floor
    stand: null, // the Analytics view's { key, lines, gear | bodies | plan } (arenaPlatform.js); null = an empty platform
    unit: "lb",
    yaw: 0, // the Analytics seat's turn, in degrees
    turnedAt: 0,
    rows: 0, // room rows the open stage shows; 0 = all of them
    block: null, // the program board (arenaBoards.blockBoard); null = PROGRAMS
    crowd: [], // each week's workouts by day, oldest first, STAND_WEEKS long (ArenaStage roomFacts)
    spot: null, // { week, day, nth } the open workout's fan (arenaBoards.seatSpot); null = none
    seats: 0, // finished workouts, for the banners
    streak: 0, // weeks in a row, for the History board
    bestStreak: 0, // the longest ever, for what it added to the stands
  };

  function readInk() {
    inkVersion += 1;
    RAMP = rampFor(readAccent());
    const bytes = new Uint8Array(RAMP.buffer);
    INK = Array.from({ length: 9 }, (_, i) => `rgb(${bytes[i * 4]} ${bytes[i * 4 + 1]} ${bytes[i * 4 + 2]})`);
  }
  readInk();

  /* ---------- where the camera stands ---------- */

  const bowlShown = () => cam.at === "bowl";

  const homeSeat = () => seat("home", { w: W, h: H });
  const seatNow = () => blendSeat(homeSeat(), seat("analytics", { w: W, h: H, yaw: s.yaw }), fly.f);

  /* A bowl seat on the way in: the same small step back as the halls'. */
  const step = () => Math.round(dip.push * STEPS);
  const pushed = (st) => {
    const back = 1 - step() / STEPS;
    return back ? { ...st, zoom: st.zoom * (1 - (1 - BACK.zoom) * back), oy: st.oy - BACK.up * back } : st;
  };

  /* The hung board's row: a fixed drop above the platform, never above what the open stage shows. */
  function boardY(st) {
    const y = Math.round(st.oy - mix(HANG.home, HANG.analytics, fly.f));
    return s.rows ? Math.max(y, H - s.rows + 12) : y;
  }

  /* A closer look stays inside the view. */
  const focusIn = (point) => ({ x: clamp(point.x, W / 6, (W * 5) / 6), y: clamp(point.y, H / 6, (H * 5) / 6) });

  /** The room pixel at the canvas's top left. */
  const view = () => zoomView({ camX: 0, camY: 0, viewW: W, viewH: H, focus: zoom.focus, zoom: zoom.z });

  /* ---------- what the boards say ---------- */

  const cheering = (now) => now - s.egg < CHEER_MS;

  function restLeft(now) {
    if (!s.live || !s.rest) return 0;
    return Math.max(0, s.rest.startedAtMs + s.rest.durationMs - now);
  }

  /* Home's week faces, one at a time every FACE_MS; reduced motion keeps the first. */
  const weekFacesNow = () =>
    s.homeFaces && s.homeFaces.length
      ? s.homeFaces
      : [
          ["7 DAYS", count(s.week.sets || 0, "SET", "SETS")],
          ["WORKOUTS", String(s.week.workouts || 0)],
        ];
  const weekFace = (now) => {
    const faces = weekFacesNow();
    return faces[prefersReducedMotion() ? 0 : Math.floor(now / FACE_MS) % faces.length];
  };
  /* A stand with more to say turns the same way, from its first face each time it changes. */
  const standFace = (now) => {
    const faces = stood?.faces;
    if (!faces || prefersReducedMotion()) return stood?.lines || ["ANALYTICS", ""];
    return faces[Math.floor(Math.max(0, now - s.stoodAt) / FACE_MS) % faces.length];
  };

  const logging = () => Boolean(s.live) && s.place === "home";
  const wantWide = (now) => (restLeft(now) > 0 || logging() ? 1 : 0);

  /** Build the input for boardFace / railFace from live state. Half way through the camera move the board turns over. */
  function faceInput(now) {
    const left = restLeft(now);
    return {
      rest: left > 0 && s.rest ? { leftSec: Math.ceil(left / 1000), durationSec: s.rest.durationMs / 1000 } : null,
      saved: now < s.savedUntil ? { name: s.savedName } : null,
      cheer: cheering(now),
      logging: logging()
        ? {
            name: s.live.name,
            elapsedSec: Math.floor((now - s.live.startedAtMs) / 1000),
            setsDone: s.live.sets || 0,
            block: s.live.block || null,
          }
        : null,
      place: fly.f < 0.5 ? "home" : "analytics", // the board hangs in the bowl, whatever page the hall is showing
      week: weekFace(now),
      analytics: standFace(now),
    };
  }

  /* The scoreboard for drawRoom. It widens for the live line and REST, and stays blank until it is wide enough. */
  function hungBoard(now, y) {
    const face = boardFace(faceInput(now));
    const wideFace = Boolean(face.rest || face.wide);
    return {
      w: Math.round(38 + 26 * ease.wide),
      y,
      ...(face.rest ? { rest: face.rest, bar: face.bar } : { l1: face.l1 || "", l2: face.l2 || "" }),
      hide: wideFace ? ease.wide < 0.9 : ease.wide > 0.1,
      days: fly.f < 0.5 ? s.week.days.map(Boolean) : null,
      bare: s.crownAway === "board",
      lit: now < s.savedUntil,
    };
  }

  /* The towers come on left, then right, when a workout starts. */
  const towers = (now) => s.towerAt.map((at) => (now >= at ? 1 : 0));

  /* ---------- the bowl ---------- */

  /* The room behind the platform, redrawn only when something in it changed. */
  function roomPic(now, st, y) {
    const board = hungBoard(now, y);
    const from = s.rows ? Math.max(0, H - s.rows) : 0;
    const o = { power: Math.round(ease.power * 100) / 100, towers: towers(now), board, from };
    const key = JSON.stringify([st, o]);
    if (key !== pics.roomKey) {
      pics.roomKey = key;
      pics.rect = drawRoom(pics.room, st, o);
      drawRoof(pics.room, st, from);
      upscale(pics.base, pics.room);
    }
    return pics.rect;
  }

  /* The screen the figures stand against, built like the hung scoreboard: a
     frame on two feet around a near-black face, so an unworked muscle still
     reads in every palette. */
  function muscleBoard(pix, x, y, w, h) {
    const bar = (a, b, c, d, v) => {
      for (let j = Math.max(0, b); j < Math.min(pix.h, b + d); j += 1) {
        for (let i = Math.max(0, a); i < Math.min(pix.w, a + c); i += 1) {
          pix.data[j * pix.w + i] = v;
          pix.mask[j * pix.w + i] = 1;
        }
      }
    };
    for (const fx of [x + 10, x + w - 28]) {
      bar(fx, y + h, 18, 5, 3);
      bar(fx, y + h + 1, 18, 1, 6);
    }
    bar(x, y, w, h, 4);
    bar(x, y, w, 1, 7);
    bar(x, y, 1, h, 5);
    bar(x + w - 1, y, 1, h, 3);
    bar(x, y + h - 1, w, 1, 2);
    bar(x + 2, y + 2, w - 4, h - 4, 0);
    // a mirror: the floor's light low in the glass, and two slants of glare
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let j = 0; j < h - 4; j += 1) {
      for (let i = 0; i < w - 4; i += 1) {
        const low = Math.max(0, (j - h * 0.72) / (h * 0.28));
        const slant = (i + j * 0.55) % (w * 0.62);
        const glare = slant > 14 && slant < 22 ? 0.55 : slant > 25 && slant < 28 ? 0.4 : 0;
        const v = 0.12 + low * 1.1 + glare;
        const step = Math.floor(v) + (v % 1 > (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16 ? 1 : 0);
        if (step) bar(x + 2 + i, y + 2 + j, 1, 1, step);
      }
    }
  }

  /* Muscles: the front and back figures on their board as one layer, with the map a tap reads. */
  function bodyLayer(st, item, t) {
    const g = outCubic(t);
    const key = JSON.stringify([W, H, st.oy, item, g]);
    if (bodies.key === key) return bodies.layer;
    const pix = makePix(W * GS, H * GS);
    pix.mask = new Uint8Array(pix.data.length);
    if (!hit.map || hit.map.length !== pix.data.length) hit.map = new Uint8Array(pix.data.length);
    else hit.map.fill(0);
    const heat = Object.fromEntries(Object.entries(item.heat).map(([m, v]) => [m, v * g]));
    const y = Math.round(st.oy * GS) + 13 - BODY_H + Math.round((1 - g) * -26);
    muscleBoard(pix, W - MUSCLE_BOARD_W / 2, y - MUSCLE_BOARD_PAD, MUSCLE_BOARD_W, BODY_H + MUSCLE_BOARD_PAD * 2);
    drawBody(pix, "front", W - 4 - BODY_W, y, heat, item.selected, hit.map);
    drawBody(pix, "back", W + 4, y, heat, item.selected, hit.map);
    bodies.key = key;
    bodies.layer = { x: 0, y: 0, w: pix.w, h: pix.h, steps: pix.data, mask: pix.mask };
    return bodies.layer;
  }

  /* What stands on the platform right now, as a layer for the seat, or null. */
  function standLayer(now, st, t, fast) {
    const power = Math.round(ease.power * 100) / 100;
    if (fly.f === 0) return null;
    const item = stood;
    if (!item) return null;
    if (item.gear) return gearLayer({ kind: item.gear, weight: item.weight, from: item.from, unit: s.unit, t, act: fly.f === 1 ? rep.t : 0, seat: st, power, fast });
    if (item.plan) return planLayer({ stacks: item.plan, t, act: fly.f === 1 ? rep.t : 0, seat: st, power, fast });
    if (item.bodies) return bodyLayer(st, item.bodies, t);
    return null;
  }

  /* The end of a rep: a band of light crosses the gear. */
  function glint(pix, layer) {
    if (!rep.on || rep.t < GLINT_FROM) return;
    const p = (rep.t - GLINT_FROM) / (1 - GLINT_FROM);
    const at = p * (layer.w + layer.h * 0.5 + 16) - 8;
    for (let j = 0; j < layer.h; j += 1) {
      const from = Math.max(0, Math.ceil(at - 5 - j * 0.5));
      const to = Math.min(layer.w, at + 5 - j * 0.5);
      for (let i = from; i < to; i += 1) {
        const v = layer.steps[j * layer.w + i];
        if (!layer.mask[j * layer.w + i] || v < 3) continue; // the floor's shadow stays dark
        const x = layer.x + i;
        const y = layer.y + j;
        if (x >= 0 && y >= 0 && x < pix.w && y < pix.h) pix.data[y * pix.w + x] = Math.min(8, v + 2);
      }
    }
  }

  /* A layer made for the Analytics seat, drawn for a seat on its way out: it
     scales about the platform and dithers away, so the camera never waits on it. */
  function paintLeaving(pix, layer, st, a, keep) {
    const k = st.zoom / a.zoom;
    const m = W; // the platform's column on the fine picture
    const y0 = Math.max(0, Math.floor((layer.y - a.oy * GS) * k + st.oy * GS));
    const y1 = Math.min(pix.h, Math.ceil((layer.y + layer.h - a.oy * GS) * k + st.oy * GS));
    const x0 = Math.max(0, Math.floor((layer.x - m) * k + m));
    const x1 = Math.min(pix.w, Math.ceil((layer.x + layer.w - m) * k + m));
    for (let y = y0; y < y1; y += 1) {
      const v = Math.floor((y - st.oy * GS) / k + a.oy * GS) - layer.y;
      if (v < 0 || v >= layer.h) continue;
      for (let x = x0; x < x1; x += 1) {
        const u = Math.floor((x - m) / k + m) - layer.x;
        if (u < 0 || u >= layer.w || !layer.mask[v * layer.w + u] || hash(x >> 1, y >> 1) > keep) continue;
        pix.data[y * pix.w + x] = layer.steps[v * layer.w + u];
      }
    }
  }

  /* Things that change the crowd for a moment: camera flashes, a cheer's wave, a held Start button. */
  function stir(now, st, flashing, reduced) {
    const { fine, room } = pics;
    const wave = cheering(now) && !reduced ? (((now - s.egg) % (CHEER_MS / 2)) / (CHEER_MS / 2)) * (W + 16) - 8 : -99;
    if (!flashing && wave < -50 && ease.stir < 0.02) return;
    const floor = Math.round(st.oy - 18 * st.zoom);
    const dot = (x, y, v) => {
      for (let j = 0; j < GS; j += 1) for (let i = 0; i < GS; i += 1) fine.data[(y * GS + j) * fine.w + x * GS + i] = v;
    };
    const top = Math.max(1, s.rows ? H - s.rows : 0, floor - 100);
    for (let y = top; y < floor; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const v = room.data[y * W + x];
        if (v < 3 || v > 6 || room.data[(y - 1) * W + x] > 2) continue; // heads only
        if (flashing && Math.random() < 0.05) dot(x, y, 8);
        else if (Math.abs(x - wave) < 5) dot(x, y - 1, 7);
        else if (hash(x, y) < ease.stir * 0.6) dot(x, y, Math.min(8, v + 2));
      }
    }
  }

  function drawBowl(now, reduced, flashing) {
    const own = seatNow();
    const st = pushed(own);
    const rect = roomPic(now, st, boardY(own));
    const { fine, base } = pics;
    fine.data.set(base.data);
    stir(now, st, flashing, reduced);
    hit.on = false;
    standing = null;
    const leaving = stood && fly.f > 0.35 && fly.f < 1;
    if (fly.f === 0 || (fly.f === 1 && land.on)) {
      const turning = now - s.turnedAt < TURN_REST_MS;
      const layer = standLayer(now, st, land.t, (land.t < 1 && !land.held) || turning || rep.on);
      if (stood?.bodies && fly.f === 1) {
        shadow(fine, W + 3, Math.round(st.oy * GS) + 20, MUSCLE_BOARD_W / 2 + 4, 5);
        hit.on = land.t >= 1 && !dip.phase;
      }
      paintLayer(fine, layer);
      if (layer && fly.f === 1 && land.t >= 1 && !dip.phase) {
        standing = layer;
        glint(fine, layer);
      }
    } else if (leaving && land.on) {
      // Only what is already kept: never a fresh render inside the camera move.
      const a = seat("analytics", { w: W, h: H, yaw: s.yaw });
      const layer = standLayer(now, a, 1, false);
      if (layer) paintLeaving(fine, layer, st, a, (fly.f - 0.35) / 0.55);
    }
    if (dip.light < 1) dim(fine, fine, dip.light, s.rows ? Math.max(0, H - s.rows) : 0);
    boardOver(fine, pics.room, rect);
    if (flashing && rect) {
      // The board's edge lights with the flash.
      const [x0, , x1, y1] = rect;
      const y0 = y1 - 17;
      for (let y = y0 * GS; y < y1 * GS; y += 1) {
        if (y < 0) continue;
        for (let x = x0 * GS; x < x1 * GS; x += 1) {
          if (y < (y0 + 1) * GS || y >= (y1 - 1) * GS || x < (x0 + 1) * GS || x >= (x1 - 1) * GS) fine.data[y * fine.w + x] = 8;
        }
      }
    }
    blit(fine, pics.img, RAMP);
    bowlG.putImageData(pics.img, 0, 0);
    return st;
  }

  /* Up close, the Log: he blinks, and a tap makes him press a tiny bar. */
  function logChamp(now, reduced, st) {
    if (zoom.z < 1.8) return;
    const v = view();
    const [X, Y] = project(st, ...LOG_SEAT);
    const k = zoom.z * GS;
    const u = 1 / 3;
    const on = cheering(now);
    const beat = on && !reduced ? Math.abs(Math.sin((now - s.egg) / 150)) : 0;
    const x0 = Math.round(X) + 0.5 - 5.5 * u;
    const y0 = Math.round(Y) + 2 - 11 * u - beat * 1.1;
    const shut = !on && !reduced && now % BLINK_MS < BLINK_SHUT_MS;
    const px = (x, y, c, w = u, h = u) => {
      const X0 = Math.round((x - v.x) * k);
      const Y0 = Math.round((y - v.y) * k);
      G.fillStyle = INK[c];
      G.fillRect(X0, Y0, Math.max(1, Math.round((x + w - v.x) * k) - X0), Math.max(1, Math.round((y + h - v.y) * k) - Y0));
    };
    LOG.forEach((row, ry) =>
      [...row].forEach((ch, rx) => {
        if (ch !== ".") px(x0 + rx * u, y0 + ry * u, ch === "w" && shut ? 6 : LOG_INK[ch]);
      })
    );
    if (!on) return;
    const by = y0 - 1.4 - beat * 0.7;
    px(x0 - u, by, 6, u, y0 + 5 * u - by);
    px(x0 + 11 * u, by, 6, u, y0 + 5 * u - by);
    px(x0 - 1.4, by, 8, 11 * u + 2.8, u);
    for (const ex of [x0 - 1.4, x0 + 11 * u + 0.8]) px(ex, by - 2 * u, 7, 2 * u, 5 * u);
  }

  /* Five taps on the Home crown: it rains crowns in here, and they land on the floor. */
  function crownRain(now) {
    if (now - s.rain >= RAIN_MS) return;
    const top = s.rainTop - 8;
    const floor = H - 14;
    for (let i = 0; i < 16; i += 1) {
      const t = (now - s.rain - i * 120) / 1100;
      if (t < 0 || t > 1.5) continue;
      const x = Math.round(2 + hash(i, 7) * (W - 13));
      const y = Math.round(top + Math.min(1, t * t) * (floor - top));
      G.fillStyle = INK[t > 1 ? 6 : 8];
      CROWN.forEach((row, ry) =>
        [...row].forEach((ch, rx) => {
          if (ch === "#") G.fillRect((x + rx) * GS, (y + ry) * GS, GS, GS);
        })
      );
    }
  }

  /* ---------- the halls ---------- */

  /* What a hall's picture is made of. */
  function hallFacts(name) {
    if (name === "library" && s.rack?.lines) return { lines: s.rack.lines, cells: null };
    const lines = hallLines(name, { workouts: s.seats, block: s.block, streak: s.streak, known: name === "library" ? s.blockKnown : s.workoutsKnown });
    if (name === "history") return { lines, crowd: s.crowd, spot: s.spot, workouts: s.seats, weeks: keepsakeWeeks(s.bestStreak) };
    if (name === "library") return { lines, cells: s.block ? s.block.cells : null };
    return { lines, earned: banners(s.seats).map((b) => b.earned) };
  }

  const hallKey = (facts) => JSON.stringify([W, H, facts]);
  /* The part of them the room itself is drawn from, without what hangs in it. */
  const bareFacts = (name, facts) => ({
    w: W,
    h: H,
    ...(name === "history" ? { crowd: facts.crowd, spot: facts.spot, workouts: facts.workouts, weeks: facts.weeks } : {}),
    ...(name === "profile" ? { earned: [facts.earned[0]] } : {}),
  });
  const bareKey = (name, facts) => JSON.stringify(bareFacts(name, facts));

  /* One finished picture per hall, drawn whole and only when its facts or the
     size change (tens of milliseconds); a new colour only re-blits it. `hold`
     keeps a stale one of the right size, so a move never stops to redraw. */
  function hallPic(name, hold = false) {
    const facts = hallFacts(name);
    const key = hallKey(facts);
    const size = `${W}x${H}`;
    const had = halls[name] || (halls[name] = { key: "", size: "", pic: null, canvas: document.createElement("canvas"), img: null, ink: 0 });
    if (had.key !== key && !(hold && had.size === size)) {
      had.pic = drawHall(name, { w: W, h: H, ...facts });
      had.key = key;
      had.bare = bareKey(name, facts);
      had.ink = 0;
      if (had.size !== size) {
        had.size = size;
        had.canvas.width = W * GS;
        had.canvas.height = H * GS;
        had.img = had.canvas.getContext("2d").createImageData(W * GS, H * GS);
      }
    }
    if (had.ink !== inkVersion) {
      blit(had.pic, had.img, RAMP);
      had.canvas.getContext("2d").putImageData(had.img, 0, 0);
      had.ink = inkVersion;
    }
    return had;
  }

  /* Once the arena has settled, draw the halls nobody has asked for yet, one per
     idle turn, so the first swipe has no hitch. */
  const whenIdle = window.requestIdleCallback
    ? (fn) => window.requestIdleCallback(fn, { timeout: 2000 })
    : (fn) => window.setTimeout(fn, 200);
  const cancelIdle = window.requestIdleCallback ? window.cancelIdleCallback.bind(window) : window.clearTimeout.bind(window);

  function predraw() {
    const busy = () => dead || raf || !cam.ready || s.covered || document.hidden;
    if (idle || busy()) return;
    const name = HALLS.find((n) => halls[n]?.key !== hallKey(hallFacts(n)));
    if (!name) return askViews();
    idle = whenIdle(() => {
      idle = 0;
      if (busy()) return; // the next settled frame asks again
      hallPic(name);
      predraw();
    });
  }

  /* Then the worker draws each hall's steps, one hall at a time. Without them
     (still drawing, or no worker here) a move is the lights alone. */
  function askViews() {
    if (crew.off || crew.job || prefersReducedMotion()) return;
    const name = HALLS.find((n) => views[n]?.key !== halls[n].bare);
    if (!name) return;
    try {
      crew.worker ||= new Worker(new URL("./room/hallWorker.js", import.meta.url), { type: "module" });
    } catch {
      crew.off = true;
      return;
    }
    crew.worker.onerror = () => {
      crew.off = true;
      crew.job = null;
      crew.worker.terminate();
    };
    crew.worker.onmessage = ({ data: { k, pic } }) => {
      const { job } = crew;
      job.pics[k] = pic;
      if (k < STEPS - 1) return;
      crew.job = null;
      views[job.name] = { key: job.key, pics: job.pics };
      predraw();
    };
    crew.job = { name, key: halls[name].bare, pics: [] };
    crew.worker.postMessage({ name, steps: STEPS, facts: bareFacts(name, hallFacts(name)) });
  }

  /* A hall on the way in or out: its step, with the lights where they are, and the board lit in front. */
  function drawStep(hall, name) {
    const had = views[name];
    const pic = (had?.key === hall.bare && had.pics[step()]) || hall.pic;
    const from = s.rows ? Math.max(0, H - s.rows) : 0;
    dim(pics.fine, pic, dip.light, from);
    hangOver(pics.fine, hall.pic.hung, from, s.crownAway === "board", name === "library" ? hallDrop(hall) : 0);
    blit(pics.fine, pics.img, RAMP);
    bowlG.putImageData(pics.img, 0, 0);
  }

  /* One fine pixel of the hall on screen. */
  const setHall = (i, j, v, wide = 1, tall = 1) => {
    G.fillStyle = INK[v];
    G.fillRect(i, j, wide, tall);
  };

  /* The cat off its spot: what is behind it, then wherever it is now. */
  function drawTrick({ x: cx, y: cy, under }) {
    const [bx, by, bw] = CAT_BOX;
    under.forEach((v, i) => setHall(cx + bx + (i % bw), cy + by + Math.floor(i / bw), v));
    cat.draw(setHall);
  }

  /* The week 3 lights blink in turn while the cameras flash. Each under 2 times a second: no fast strobing. */
  function strobe(bulbs) {
    const beat = Math.floor(Date.now() / 180);
    bulbs.forEach(([i, j], n) => {
      for (let k = 0; k < 3; k += 1) if ((beat + n + k) % 3) setHall(i + k * 2 * GS, j, 3, GS, 2 * GS);
    });
  }

  /* The hung board comes down as far as a short stage needs, so its crown is never cut. */
  const hallDrop = (hall) => (s.rows ? Math.max(0, H - s.rows + 4 - hall.pic.crown) : 0);

  /* What stands on the weight room's mat, as a layer for its camera. */
  function rackLayer(fast = false) {
    const st = { ...underSeat({ w: W, h: H, tilt: 13 }), yaw: s.yaw };
    const o = { t: mat.t, act: rep.on ? rep.t : 0, seat: st, power: 1, fast };
    if (!s.rack?.gear && !s.rack?.plan) return gearLayer({ kind: "floor", weight: 225, turn: -24, ...o });
    if (s.rack.plan) return planLayer({ stacks: s.rack.plan, ...o });
    return gearLayer({ kind: s.rack.gear, weight: s.rack.weight, from: s.rack.from, unit: s.unit, ...o });
  }

  /* The weight room with its gear in it, lit at `light`. The board hangs in front, always lit. */
  function drawRack(hall) {
    const turning = Date.now() - s.turnedAt < TURN_REST_MS;
    const layer = rackLayer(mat.t < 1 || turning || rep.on);
    pics.fine.data.set(hall.pic.data);
    paintLayer(pics.fine, layer);
    if (dip.light < 1) dim(pics.fine, pics.fine, dip.light, 0);
    standing = mat.t >= 1 && !dip.phase ? layer : null;
    if (standing) glint(pics.fine, layer);
    hangOver(pics.fine, hall.pic.hung, 0, s.crownAway === "board", hallDrop(hall));
    blit(pics.fine, pics.img, RAMP);
    bowlG.putImageData(pics.img, 0, 0);
  }

  /* The hall on screen, and at rest History's cat and camera flashes. */
  function drawHallNow(name, flashing) {
    const hall = hallPic(name, Boolean(dip.phase));
    if (name === "library" && step() === STEPS) {
      drawRack(hall);
      G.drawImage(bowlCanvas, 0, 0);
      return;
    }
    if (dip.light < 1 || step() < STEPS) {
      drawStep(hall, name);
      G.drawImage(bowlCanvas, 0, 0);
      return;
    }
    G.drawImage(hall.canvas, 0, 0);
    const gone = hall.pic.crowns[s.crownAway];
    gone?.px.forEach((v, i) => setHall(gone.x + (i % gone.w), gone.y + Math.floor(i / gone.w), v));
    if (name !== "history") return;
    if (cat.busy() && hall.pic.cat) drawTrick(hall.pic.cat);
    if (!flashing) return;
    strobe(hall.pic.bulbs);
    for (const [hx, hy] of hall.pic.heads) if (Math.random() < 0.12) setHall(hx, hy, 8, GS, GS);
  }

  /* ---------- the frame ---------- */

  function draw(now, reduced) {
    const flashing = now < s.flashUntil;
    G.imageSmoothingEnabled = false;
    // A closer look is a crop of the room.
    const v = view();
    if (zoom.z > 1) G.setTransform(zoom.z, 0, 0, zoom.z, -v.x * GS * zoom.z, -v.y * GS * zoom.z);
    let st = null;
    if (bowlShown()) {
      st = drawBowl(now, reduced, flashing);
      G.drawImage(bowlCanvas, 0, 0);
    } else drawHallNow(cam.at, flashing && !reduced);
    G.setTransform(1, 0, 0, 1, 0, 0);
    if (st) logChamp(now, reduced, st);
    if (!reduced) crownRain(now);
  }

  /* Folded canvas: strip = the bowl cut at its scoreboard, rail = the balcony front. Redraw when the face changes. */
  function drawFold(now) {
    if (!stripG) return;
    const input = faceInput(now);
    const rail = foldMode === "rail";
    const face = rail ? railFace(input) : boardFace(input);
    const flashing = now < s.flashUntil;
    const sig = [
      foldMode, face.rest || face.line || face.l1 || "", face.l2 || "", face.bar == null ? -1 : Math.round(face.bar * 100),
      flashing, W, SH, s.place, Math.round(ease.wide * 100), Math.round(ease.power * 50), s.week.days.join(""),
      towers(now).join(""), Math.round(fly.f * 50), s.crownAway,
    ].join("|");
    if (sig === stripSig) return;
    stripSig = sig;
    if (rail) {
      const busy = input.rest || input.saved || input.logging;
      drawRail(stripG, { ramp: INK, w: W, h: ARENA_RAIL_ROWS, face: busy ? face : null, rest: Boolean(input.rest) });
      return;
    }
    // The same room, moved so the board and its week lights sit at the bottom of the cut.
    const open = homeSeat();
    const y = SH - 24;
    drawRoom(pics.strip, { ...open, h: SH, oy: y + HANG.home }, { power: ease.power, towers: towers(now), board: hungBoard(now, y) });
    blit(pics.strip, pics.stripImg, RAMP);
    stripG.putImageData(pics.stripImg, 0, 0);
  }

  /* Where the lights and the camera are: `p` 0..1 of the way out of a place, or into one. */
  const outOf = (p) => ({ light: 1 - (1 - DIP_LOW) * p * p, push: 1 });
  const into = (p) => ({ light: mix(DIP_LOW, 1, Math.min(1, outCubic(p) * 1.05)), push: outCubic(p) });

  /* Room to room. A new goal half way starts from the light there is now: back up if it is this room, down and over if not. */
  function moveCamera(dt, cut, scrub) {
    const goal = roomOf(s.place);
    const toward = scrub ? roomOf(scrub.place) : goal;
    const start = (phase, dur) => Object.assign(dip, { phase, dur, t: 0, from: { light: dip.light, push: dip.push } });
    if (cut) {
      cam.at = goal;
      Object.assign(dip, { phase: "", light: 1, push: 1 });
      return;
    }
    if (toward !== goal) {
      const over = scrub.t >= DIP_AT;
      cam.at = over ? toward : goal;
      Object.assign(dip, { phase: "held" }, over ? into((scrub.t - DIP_AT) / (1 - DIP_AT)) : outOf(scrub.t / DIP_AT));
      return;
    }
    dip.t += dt; // frame by frame, so a page that is slow to open never swallows the move
    // the share of the way down the light already is
    const down = (light) => Math.sqrt(clamp((1 - light) / (1 - DIP_LOW), 0, 1));
    if (cam.at !== goal) {
      if (dip.phase !== "down") start("down", DIP_MS * (1 - down(dip.light)));
      const p = dip.dur ? clamp(dip.t / dip.dur, 0, 1) : 1;
      dip.light = outOf(mix(down(dip.from.light), 1, p)).light;
      if (p < 1) return;
      cam.at = goal;
      Object.assign(dip, into(0));
      start("up", RISE_MS);
      return;
    }
    if (!dip.phase) return;
    if (dip.phase !== "up") start("up", RISE_MS * Math.max(1 - dip.push, 1 - dip.light));
    const p = dip.dur ? clamp(dip.t / dip.dur, 0, 1) : 1;
    dip.light = mix(dip.from.light, 1, Math.min(1, outCubic(p) * 1.05));
    dip.push = mix(dip.from.push, 1, outCubic(p));
    if (p >= 1) Object.assign(dip, { phase: "", light: 1, push: 1 });
  }

  function frame(t) {
    raf = 0;
    if (dead) return;
    const now = Date.now();
    const tNow = typeof t === "number" ? t : performance.now();
    const dt = lastT ? Math.min(64, tNow - lastT) : 16;
    lastT = tNow;
    const reduced = prefersReducedMotion();
    const visible = !document.hidden && !s.covered;
    const cut = reduced || !cam.ready || !visible;

    /* A sideways drag between tabs holds the camera part-way to the next
       place (scrub); the next free frame moves on from where the finger left it. */
    const scrub = cut ? null : s.scrub;
    moveCamera(dt, cut, scrub);

    // Home's seat or Analytics': the camera move. Out of sight, the bowl just takes the right seat.
    const goal = s.place === "analytics" ? 1 : 0;
    if (scrub && inBowl(s.place) && inBowl(scrub.place)) {
      fly.f = mix(goal, scrub.place === "analytics" ? 1 : 0, scrub.t);
      fly.to = NaN;
      fly.dur = 0;
    } else if (inBowl(s.place)) {
      if (cut || (!bowlShown() && !scrub)) {
        fly.f = goal;
        fly.to = goal;
        fly.dur = 0;
      } else if (goal !== fly.to) {
        fly.from = fly.f;
        fly.to = goal;
        fly.t0 = tNow;
        fly.dur = (goal ? FLY_IN_MS : FLY_OUT_MS) * Math.abs(goal - fly.f);
        if (!fly.dur) fly.f = goal;
      }
    } else if (scrub && inBowl(scrub.place)) {
      fly.f = scrub.place === "analytics" ? 1 : 0;
      fly.to = fly.f;
      fly.dur = 0;
    }
    if (fly.dur) {
      const p = clamp((tNow - fly.t0) / fly.dur, 0, 1);
      fly.f = mix(fly.from, fly.to, glide(p));
      if (p >= 1) {
        fly.f = fly.to;
        fly.dur = 0;
      }
    }

    if (cut || s.place === "analytics" || !bowlShown() || fly.f === 0) stood = s.stand;

    /* The platform's gear lands once the camera is there, and again for a new
       one. Scrolled out of sight (the fold is over the stage) it waits. */
    const key = stood?.key || "";
    const seen = visible && !s.strip;
    if (!bowlShown()) {
      // coming back, the platform is empty and the gear lands again
      land.on = false;
      land.held = false;
      land.t = 1;
    } else if (fly.f === 1 && !fly.dur) {
      if (!land.on && (dip.phase || !inBowl(s.place))) land.t = 1; // not there yet
      else if (!key) land.on = false;
      else if (!land.on || key !== land.key) {
        land.on = true;
        land.key = key;
        land.t0 = tNow;
        land.held = !reduced && !seen;
        land.t = land.held || !cut ? 0 : 1;
      } else if (land.held) {
        if (reduced || seen) land.held = false;
        land.t0 = tNow;
        land.t = reduced ? 1 : 0;
      } else if (land.t < 1) land.t = cut ? 1 : clamp((tNow - land.t0) / LAND_MS, 0, 1);
    } else if (fly.f < 0.35) {
      land.on = false;
      land.held = false;
      land.t = 1;
    }

    /* The weight room's gear lands the same way: once you are in, and again for something new. */
    if (cam.at !== "library") mat.key = "";
    else if (dip.phase !== "down") {
      const now2 = s.rack?.key || "bar";
      if (now2 !== mat.key) {
        mat.key = now2;
        mat.t0 = tNow;
        mat.t = cut ? 1 : 0;
      } else if (dip.phase) mat.t0 = tNow;
      else if (mat.t < 1) mat.t = cut ? 1 : clamp((tNow - mat.t0) / LAND_MS, 0, 1);
    }

    if (rep.on) {
      rep.t = clamp((tNow - rep.t0) / REP_MS, 0, 1);
      if (cut || rep.t >= 1 || (cam.at === "library" ? mat.t < 1 : fly.f !== 1 || land.t < 1) || dip.phase) {
        rep.on = false;
        rep.t = 0;
      }
    }

    if (cat.busy()) {
      if (!visible || s.place !== "history" || scrub) cat.stop();
      else if (cat.step(tNow) === "fight") {
        s.flashUntil = now + 1400; // every camera in the house
        buzz([18, 50, 14, 60, 18, 70, 24]);
      }
    }

    // The zoom eases the way the camera moves; reduced motion or a covered stage cuts.
    if (reduced || !visible) zoom.dur = 0;
    if (zoom.dur) {
      const p = clamp((tNow - zoom.t0) / zoom.dur, 0, 1);
      zoom.z = mix(zoom.from, zoom.to, glide(p));
      if (p >= 1) zoom.dur = 0;
    } else {
      zoom.z = zoom.to;
    }

    const k = cut ? 1 : 1 - Math.exp(-dt / 80);
    const left = restLeft(now);
    const starting = s.live && now < s.towerAt[1];
    const wantPower =
      s.place === "analytics"
        ? 1
        : starting
          ? now < s.towerAt[0] ? 0.3 : 0.7
          : left > 0 && s.rest
            ? 1 - 0.6 * (left / s.rest.durationMs)
            : !s.live && now < s.savedUntil
              ? SAVED_POWER
              : 1;
    const wantStir = s.holding ? 1 : 0;
    const wideTo = wantWide(now);
    ease.power += (wantPower - ease.power) * (cut ? 1 : 1 - Math.exp(-dt / 120));
    ease.wide += (wideTo - ease.wide) * Math.min(1, k * 2.4);
    ease.stir += (wantStir - ease.stir) * k;
    cam.ready = true;
    const easing =
      Math.abs(wantPower - ease.power) > 0.01 || Math.abs(wideTo - ease.wide) > 0.03 || Math.abs(wantStir - ease.stir) > 0.02;
    if (!easing) {
      ease.power = wantPower;
      ease.wide = wideTo;
      ease.stir = wantStir;
    }

    if (visible) draw(now, reduced);
    if (!document.hidden && s.strip) drawFold(now);

    // Frames run only while something moves, and only on screen (the lights and the board also move on the strip).
    const flashing = now < s.flashUntil && !reduced;
    const moving =
      visible &&
      !reduced &&
      (dip.phase === "down" ||
        dip.phase === "up" ||
        fly.dur > 0 ||
        zoom.dur > 0 ||
        (fly.f === 1 && land.on && land.t < 1 && !land.held) ||
        (cam.at === "library" && mat.t < 1) ||
        rep.on ||
        cat.busy() ||
        cheering(now) ||
        now - s.rain < RAIN_MS);
    if (moving || (easing && !cut) || flashing || (starting && !reduced)) raf = window.requestAnimationFrame(frame);
    else lastT = 0;
    syncRest(now);
    syncBlink(now, reduced);
    if (!raf) predraw();
  }

  function kick() {
    if (!raf && !dead) raf = window.requestAnimationFrame(frame);
  }

  /* The turned gear is redrawn smooth once, when the finger rests. */
  function syncRest(now) {
    window.clearTimeout(rest);
    rest = 0;
    const wait = s.turnedAt + TURN_REST_MS - now;
    if (wait > 0) rest = window.setTimeout(kick, wait + 10);
  }

  /* Up close, the Log blinks: two redraws per blink from a timer, never a frame loop. */
  function syncBlink(now, reduced) {
    const need = !raf && !dead && !reduced && zoom.to >= 1.8 && inBowl(s.place) && !document.hidden && !s.covered;
    if (!need) {
      window.clearTimeout(blink);
      blink = 0;
      return;
    }
    if (blink) return;
    const into = now % BLINK_MS;
    blink = window.setTimeout(
      () => {
        blink = 0;
        if (!raf && !dead) frame(performance.now());
      },
      (into < BLINK_SHUT_MS ? BLINK_SHUT_MS : BLINK_MS) - into + 5
    );
  }

  function zoomTo(z) {
    if (z === zoom.to) return;
    zoom.from = zoom.z;
    zoom.to = z;
    zoom.t0 = performance.now();
    zoom.dur = ZOOM_MS;
    window.clearTimeout(blink);
    blink = 0;
    kick();
  }

  /* The clock, the rest countdown and the SAVED face change once a second;
     Home's board (room or strip), and an Analytics stand with faces, turns to its next face every FACE_MS while
     it is showing - one direct redraw from a timer, never a frame loop. */
  function syncClock() {
    const now = Date.now();
    const need = Boolean(s.live) || now < s.savedUntil;
    if (need && !clock) {
      clock = window.setInterval(() => {
        if (!s.live && Date.now() >= s.savedUntil) syncClock();
        kick();
      }, 1000);
    } else if (!need && clock) {
      window.clearInterval(clock);
      clock = 0;
    }
    const standing = s.place === "analytics" && s.stand?.faces;
    const turn = (s.strip || !s.covered) && !need && (s.facet === "home" || standing) && !prefersReducedMotion();
    if (turn && !cycle) {
      cycle = window.setTimeout(() => {
        cycle = 0;
        if (!raf && !dead) frame(performance.now());
        syncClock();
      }, FACE_MS - ((now - (standing ? s.stoodAt : 0)) % FACE_MS) + 20);
    } else if (!turn && cycle) {
      window.clearTimeout(cycle);
      cycle = 0;
    }
  }

  const catSpot = () => (s.place === "history" && cam.at === "history" && !dip.phase ? (halls.history?.pic?.cat ?? null) : null);
  const buzz = (pattern) => {
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* no haptics here - fine */
    }
  };
  const later = (ms) => window.setTimeout(kick, ms + 20);

  function resize() {
    const cssW = canvas.clientWidth || 400;
    const cssH = canvas.clientHeight || 600;
    // Phone: 4 css px per room pixel. Wide screens: about 190 rows for the full view, so the open sizes keep the board in view.
    const scale = cssW < 720 ? 4 : Math.max(2, Math.round(cssH / 190));
    const wasW = W;
    const wasH = H;
    W = Math.max(40, Math.round(cssW / scale));
    H = Math.max(24, Math.round(cssH / scale));
    if (!pics.room || W !== wasW || H !== wasH) {
      canvas.width = W * GS;
      canvas.height = H * GS;
      bowlCanvas.width = W * GS;
      bowlCanvas.height = H * GS;
      pics.room = makePix(W, H);
      pics.base = makePix(W * GS, H * GS);
      pics.fine = makePix(W * GS, H * GS);
      pics.img = bowlG.createImageData(W * GS, H * GS);
      pics.roomKey = "";
      bodies.key = "";
    }
    /* Only a new width moves where the camera should stand. The stage also
       changes height between tabs, and that must not cut a move short. */
    if (W !== wasW) cam.ready = false;
    if (strip) {
      /* Prefer CSS fold height; for strip mode always derive SH from it so
         room-pixel size matches the open room (4 css px / room px on phone). */
      const foldH = strip.clientHeight || (foldMode === "rail" ? ARENA_RAIL_ROWS * scale : scale * 30);
      SH = foldMode === "rail" ? ARENA_RAIL_ROWS : Math.max(12, Math.round(foldH / scale));
      strip.width = W;
      strip.height = SH;
      pics.strip = makePix(W, SH);
      pics.stripImg = stripG.createImageData(W, SH);
      stripSig = "";
    }
    document.documentElement.style.setProperty("--arena-px", `${scale}px`);
    kick();
  }

  return {
    set(patch) {
      // A workout starting while the room is up: the towers come on left, then right,
      // both before the logger's strip covers the room (SETTLE_MS in ArenaStage).
      if (patch.live && !s.live && cam.ready && !prefersReducedMotion()) {
        const now = Date.now();
        s.towerAt = [now + 60, now + 300];
      }
      if (patch.foldMode === "rail" || patch.foldMode === "strip") {
        const next = patch.foldMode;
        delete patch.foldMode;
        if (next !== foldMode) {
          foldMode = next;
          stripSig = "";
          /* Bitmap must match the CSS fold height at the room's pixel size
             immediately - waiting for ResizeObserver leaves SH at the old
             rail (11) while CSS is 18svh, and the strip blows up (B1). */
          resize();
        }
      }
      if (patch.stand && patch.stand !== s.stand) {
        s.stoodAt = Date.now();
        window.clearTimeout(cycle);
        cycle = 0;
      }
      Object.assign(s, patch);
      syncClock();
      kick();
    },
    /** How much of the canvas the stage shows, in css px (0 = all). Growing takes effect now, shrinking once the stage has settled. */
    show(cssPx, settleMs = 0) {
      window.clearTimeout(trim);
      const px = parseFloat(document.documentElement.style.getPropertyValue("--arena-px")) || 4;
      const rows = cssPx > 0 ? Math.min(H, Math.ceil(cssPx / px) + 1) : 0;
      const put = () => {
        s.rows = rows >= H ? 0 : rows;
        kick();
      };
      if (!rows || (s.rows && rows >= s.rows) || !settleMs) put();
      else trim = window.setTimeout(put, settleMs);
    },
    /** A sideways drag between tabs: hold the camera `t` (0..1) of the way to `place`. `null` lets go. */
    scrub(place, t = 0) {
      s.scrub = place ? { place, t: clamp(t, 0, 1) } : null;
      kick();
    },
    /** The hung board's crown on the canvas ({ x, y, w }: centre and width, as fractions), or null while no board shows. */
    crownAt() {
      if (!cam.ready || s.covered || s.strip || zoom.to > 1) return null;
      const row = inBowl(s.place) ? boardY(seatNow()) - CROWN_UP : hallPic(s.place, true).pic.crown + (s.place === "library" ? hallDrop(halls.library) : 0);
      return { x: (Math.round(W / 2) + 0.5) / W, y: (row + 3) / H, w: 9 / W };
    },
    /**
     * The crowns that can be picked up right now, as { id, strip, x, y, w, lit }: top left and width as
     * fractions of the canvas they are on, `lit` = shining through (a workout was just saved). None while the camera moves or looks closer.
     */
    crowns() {
      if (s.crownAway || !cam.ready || zoom.z > 1 || zoom.to > 1 || dip.phase || s.scrub || (inBowl(s.place) && fly.dur)) return [];
      const x = (Math.round(W / 2) - 4) / W;
      if (s.strip) {
        if (!s.covered || foldMode === "rail") return []; // the balcony has no crown
        return [{ id: "board", strip: true, x, y: (SH - 24 - CROWN_UP) / SH, w: 9 / W }];
      }
      if (inBowl(s.place)) return [{ id: "board", x, y: (boardY(seatNow()) - CROWN_UP) / H, w: 9 / W, lit: Date.now() < s.savedUntil }];
      const spots = hallPic(s.place, true).pic.crowns;
      return Object.entries(spots).map(([id, c]) => ({ id, x: c.x / (W * GS), y: c.y / (H * GS) + (s.place === "library" ? hallDrop(halls.library) / H : 0), w: c.w / (W * GS) }));
    },
    /** A crown was picked up ("board" | "shelf") or is back (""): its place stays empty meanwhile. */
    crownAway(id) {
      s.crownAway = id;
      kick();
    },
    /** The crown just landed on the board: the lights come up from low, tower by tower. */
    relight() {
      if (prefersReducedMotion() || !inBowl(s.place)) return; // the halls have no towers
      ease.power = 0.2;
      s.towerAt = [Date.now() + 80, Date.now() + 340];
      later(80);
      later(340);
      kick();
    },
    /** Turn the Analytics seat to `deg`. */
    turn(deg) {
      s.yaw = Math.round(deg) % 360;
      s.turnedAt = Date.now();
      kick();
    },
    yaw: () => s.yaw,
    /** The muscle under a spot on the canvas (fractions of its size), or null. */
    muscleAt(fx, fy) {
      if (!hit.on || !hit.map || zoom.to > 1) return null;
      const x = Math.floor(fx * W * GS);
      const y = Math.floor(fy * H * GS);
      const w = W * GS;
      // A finger is wider than a forearm: the nearest muscle within a few pixels answers.
      for (let r = 0; r <= 5; r += 1) {
        for (let j = -r; j <= r; j += 1) {
          for (let i = -r; i <= r; i += 1) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
            const X = x + i;
            const Y = y + j;
            const m = X >= 0 && Y >= 0 && X < w && Y < H * GS ? hit.map[Y * w + X] : 0;
            if (m) return MUSCLE_KEYS[m];
          }
        }
      }
      return null;
    },
    flash(ms) {
      s.flashUntil = Date.now() + ms;
      kick();
      // Reduced motion runs no flash frames: one more draw puts the edge back.
      later(ms);
    },
    /** Look closer, centred on a point from toWorld. */
    look(point) {
      zoom.focus = focusIn(point);
      zoomTo(ARENA_ZOOM);
    },
    /** Step back to the full view at 1x. */
    back() {
      zoomTo(1);
    },
    zoomed() {
      return zoom.to > 1;
    },
    focus() {
      return { ...zoom.focus };
    },
    /** Drag while zoomed: the room follows the finger. `dx`/`dy` are fractions of the canvas since `from`. */
    pan(from, dx, dy) {
      zoom.focus = focusIn({ x: from.x - (dx * W) / zoom.z, y: from.y - (dy * H) / zoom.z });
      kick();
    },
    /** The point under a spot on the canvas, given as fractions of its size. */
    toWorld(fx, fy) {
      const v = view();
      return { x: v.x + (fx * W) / zoom.z, y: v.y + (fy * H) / zoom.z };
    },
    /** A tap on what stands on the platform: it does a rep. Returns whether the tap was on it. */
    tapGear(point) {
      if (!standing || (cam.at !== "library" && (!bowlShown() || fly.f !== 1)) || prefersReducedMotion()) return false;
      const x = point.x * GS;
      const y = point.y * GS;
      const near = 5; // a finger is wider than a bar
      if (x < standing.x - near || y < standing.y - near || x > standing.x + standing.w + near || y > standing.y + standing.h + near) return false;
      if (rep.on) return true; // mid-rep: it finishes the one it is on
      rep.on = true;
      rep.t = 0;
      rep.t0 = performance.now();
      try {
        navigator.vibrate?.(12);
      } catch {
        /* no haptics here - fine */
      }
      kick();
      return true;
    },
    /** Whether a point from toWorld is on History's cat, sitting on its wall. */
    onCat(point) {
      const at = catSpot();
      if (!at || (cat.busy() && !["trick", "smug"].includes(cat.mode()))) return false;
      const near = 7; // room pixels around its middle: a finger is wider than a cat
      return Math.abs(point.x - (at.x + 5) / GS) <= near && Math.abs(point.y - (at.y + 4) / GS) <= near;
    },
    /** A tap on it: a backflip, and the cameras go off. */
    tapCat() {
      const at = catSpot();
      if (!at || cat.busy() || prefersReducedMotion()) return;
      cat.trick(performance.now(), at);
      s.flashUntil = Date.now() + 1200;
      buzz(12);
      kick();
    },
    /** Picked up, carried and let go. Let go over the stands, it falls on someone lit up: one of your workouts, never the house crowd. */
    grabCat(point) {
      const at = catSpot();
      if (!at || !cat.grab(performance.now(), at, point.x * GS, point.y * GS)) return;
      buzz(12);
      kick();
    },
    dragCat(point) {
      cat.drag(point.x * GS, point.y * GS);
      kick();
    },
    dropCat() {
      if (prefersReducedMotion()) cat.stop(); // straight back to its wall
      else cat.drop(performance.now(), halls.history?.pic?.heads ?? []);
      kick();
    },
    /** A tap up close: the Log answers it. Returns whether it did. */
    tapLog(point) {
      if (zoom.to <= 1 || !inBowl(s.place)) return false;
      const [x, y] = project(seatNow(), ...LOG_SEAT);
      if (Math.abs(point.x - x) >= 6 || Math.abs(point.y - y) >= 6) return false;
      s.egg = Date.now();
      try {
        navigator.vibrate?.(20);
      } catch {
        /* no haptics here - fine */
      }
      kick();
      later(CHEER_MS);
      return true;
    },
    /** Five crown taps. `hiddenTop`: the share of the canvas above the screen, so the crowns start where you can see them. */
    rain(hiddenTop = 0) {
      if (prefersReducedMotion()) return;
      s.rain = Date.now();
      s.rainTop = clamp(hiddenTop, 0, 1) * H;
      kick();
    },
    /** A Start button held on Home: the crowd gets up; letting go sits it down. */
    hold(on) {
      if (Boolean(on) === s.holding) return;
      s.holding = Boolean(on);
      kick();
    },
    resize,
    recolor() {
      readInk();
      stripSig = "";
      kick();
    },
    destroy() {
      dead = true;
      window.cancelAnimationFrame(raf);
      window.clearInterval(clock);
      window.clearTimeout(cycle);
      window.clearTimeout(rest);
      window.clearTimeout(trim);
      window.clearTimeout(blink);
      cancelIdle(idle);
      crew.worker?.terminate();
    },
  };
}
