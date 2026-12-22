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
 * Its pixel grid is Home's own (same size, same rows), so the walk ends on the
 * picture the stage is already showing. Reduced motion: lit from the first
 * frame, nothing moves. Colours: the arena's nine steps, no literals.
 */
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { arenaSize } from "../../lib/arenaSheet.js";
import { readAccent } from "./accent.js";
import { clamp, ground, pen, rimLine, sky, skyline } from "./room/city.js";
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

const OUT = { tilt: 27, zoom: 0.5, hang: 35 }; // the seat outside; `hang` = the board above the platform's row
const HOME_HANG = 64; // arenaEngine HANG.home
const CROWN_ROWS = 6;
const BOWL_W = 104; // room pixels the bowl covers; only a wider screen sees the streets

const mix = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const outCubic = (t) => 1 - (1 - t) ** 3;

export function createCity(canvas) {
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
    oy = Math.max(50, Math.floor((cardTop - y0) / px) - 30);
    kick();
  }

  const outside = () => ({ w: W, h: H, tilt: OUT.tilt, yaw: 0, zoom: OUT.zoom, oy, closed: true });

  /* Night sky and skyline on ground row `base`; kept until a light changes. */
  function cityPic(base, lit, slice) {
    const step = Math.round(lit * 40) / 40;
    const key = `${base}|${step}|${slice}`;
    if (key === backKey) return;
    backKey = key;
    sky(back, base, { lit: step });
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

  function drawArrive(t, slice) {
    const lit = seg(t, landMs, landMs + LIGHTS_MS);
    const landed = t >= landMs;
    const after = t - landMs;
    const rect = bowl(outside(), {
      hang: OUT.hang,
      power: Math.round((0.1 + 0.9 * outCubic(lit)) * 50) / 50,
      towers: [landed ? 1 : 0, after > 200 ? 1 : 0],
      board: { l1: after > 300 ? "LOG" : "", l2: after > 460 ? "CHAMP" : "" },
      crown: landed,
      city: 1,
      lit,
      slice,
    });
    dim(seg(t, 0, landMs) * 0.7 + seg(after, 0, 220) * 0.3);
    const P = pen(fine);
    const top = rect[1] * GS;
    if (landed) {
      P.crown(W + 1, top, GS, after < 90 ? 8 : 7); // over the dimming: it lights the rest
      if (after < 140) P.rect(W + 1 - 24, top + CROWN_ROWS * GS, 48, 1, 8);
      return;
    }
    const f = glide(seg(t, 0, landMs));
    const k = GS / px; // fine pixels per css px
    const z = mix((from.w * k) / 9, GS, f);
    P.crown(mix(from.x * k, W + 1, f), mix((from.y - y0) * k - z * 3, top, f) - Math.sin(f * Math.PI) * 18, z);
  }

  function drawWalk(t, slice) {
    const f = glide(seg(t, 60, WALK_MS - 60));
    const a = outside();
    const edge = trip.edge ?? homeEdge();
    const b = { ...seat("home", { w: W, h: H }), oy: Math.round((edge - y0) / px) - 28 };
    const st = { ...a, tilt: mix(a.tilt, b.tilt, f), zoom: mix(a.zoom, b.zoom, f), oy: mix(a.oy, b.oy, f) };
    bowl(st, {
      hang: mix(OUT.hang, HOME_HANG, f),
      power: 1,
      towers: [1, 1],
      board: f < 0.45 ? { l1: "LOG", l2: "CHAMP" } : { l1: "", l2: "" }, // Home fills it in
      city: 1 - seg(f, 0.5, 0.95),
      roof: f > 0.9,
      slice,
    });
  }

  function frame(now) {
    raf = 0;
    if (dead || !W) return;
    const calm = prefersReducedMotion();
    clock += Math.min(STALL_MS, Math.max(0, now - last));
    last = now;
    const t = calm && mode !== "walk" ? 1e6 : clock;
    const slice = calm ? 0 : Math.floor(now / WINK_MS);
    let going = false;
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
      going = t < landMs + LIGHTS_MS + 60;
    }
    blit(fine, img, ramp);
    G.putImageData(img, 0, 0);
    window.clearTimeout(wink);
    if (going) raf = window.requestAnimationFrame(frame);
    else if (mode === "walk") trip.onDone();
    else if (mode === "arrive" && !calm) wink = window.setTimeout(() => !document.hidden && kick(), WINK_MS - (now % WINK_MS) + 20);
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
      from = box || { x: window.innerWidth / 2, y: -40, w: 72 };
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
