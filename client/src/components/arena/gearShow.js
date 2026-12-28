import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { readAccent } from "./accent.js";
import { BEST_TURN, gearLayer, paintLayer } from "./room/gear.js";
import { blit, makePix, rampFor } from "./room/pix.js";
import { boardOver, drawRoom, GS, lights, seat, upscale } from "./room/room.js";

const BOARD_Y = 11; // the board hangs under its crown
const LAND_MS = 800;
const TURN_DEG = 0.6; // per css px, as on the arena's platform
const REST_MS = 140;
/* A barbell lift shows the bar itself: the rack and the bench are too tall for this cut. */
const BAR = new Set(["bench", "incline", "decline", "rack", "stand", "floor"]);
const TALL = new Set([
  "pulldown", "row", "belt", "peg", "smith", "legpress", "hack", "legext", "legcurl", "chest", "shoulder", "calf", "cable", "lowcable",
  "dips", "preacher", "thrustmachine", "pecdeck", "seatedcurl", "seatedcalf", "csrow", "hips", "assisted", "armmachine", "backext", "beltsquat",
  "straps", "sled", "situp", "ghd", "safetybar", "latraise", "abcrunch", "kickback", "standcurl", "pendulum", "shrug", "reversehyper", "pullover",
  "dipmachine", "rotary", "hicable",
]);

/** The picture's height in room pixels. A board needs room over the gear. */
export const showRows = (kind, board) => (!board ? 54 : TALL.has(kind) ? 92 : 70);

/**
 * A lift's gear on a small canvas of the arena floor: it lands when first
 * seen and turns under a sideways drag.
 * `lines` are the two lines of a board over it, or null for none.
 * `set({ weight, lines })` drops a new load in; `destroy()` lets go.
 */
export function createShow(canvas, { kind, weight, unit, lines = null }) {
  const ROWS = showRows(kind, lines);
  const g = canvas.getContext("2d");
  const bar = BAR.has(kind);
  const zoom = TALL.has(kind) ? (lines ? 0.85 : 0.78) : lines ? (bar ? 1.45 : 1.3) : undefined;
  let W = 0;
  let pics = null;
  let ramp = rampFor(readAccent());
  let yaw = 0;
  let t = prefersReducedMotion() ? 1 : 0;
  let t0 = 0;
  let raf = 0;
  let settle = 0;
  let fast = false;

  function draw() {
    if (!pics) return;
    const s = seat("best", { w: W, h: ROWS, yaw, zoom });
    const power = lights(t);
    const rect = drawRoom(pics.room, s, { power, board: lines ? { w: 38, y: BOARD_Y, l1: lines[0], l2: lines[1] } : null });
    upscale(pics.fine, pics.room);
    const layer = { kind: bar ? "floor" : kind, weight, unit, t, seat: s, power, fast: fast || t < 1 };
    paintLayer(pics.fine, gearLayer(bar ? { ...layer, turn: BEST_TURN } : layer));
    boardOver(pics.fine, pics.room, rect);
    blit(pics.fine, pics.img, ramp);
    g.putImageData(pics.img, 0, 0);
  }
  function frame(now) {
    raf = 0;
    if (t < 1) {
      t0 = t0 || now;
      t = Math.min(1, Math.max(0, (now - t0) / LAND_MS));
      if (t < 1) raf = requestAnimationFrame(frame);
    }
    draw();
  }
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  function fit() {
    const w = Math.max(40, Math.min(240, Math.round((ROWS * canvas.clientWidth) / Math.max(1, canvas.clientHeight))));
    if (!canvas.clientWidth || w === W) return;
    W = w;
    canvas.width = W * GS;
    canvas.height = ROWS * GS;
    pics = { room: makePix(W, ROWS), fine: makePix(W * GS, ROWS * GS), img: g.createImageData(W * GS, ROWS * GS) };
    draw(); // the lights-down room, until the card is seen
  }

  const size = new ResizeObserver(fit);
  size.observe(canvas);
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      kick();
    },
    { threshold: 0.4 }
  );
  seen.observe(canvas);
  const theme = new MutationObserver(() => {
    ramp = rampFor(readAccent());
    if (!raf) draw();
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-palette", "data-theme"] });

  let press = null;
  const down = (e) => {
    press = { x: e.clientX, yaw };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!press) return;
    yaw = Math.round(press.yaw + (e.clientX - press.x) * TURN_DEG) % 360;
    fast = true;
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      fast = false;
      kick();
    }, REST_MS);
    kick();
  };
  const up = () => {
    press = null;
  };
  const on = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
  for (const [name, fn] of Object.entries(on)) canvas.addEventListener(name, fn);

  return {
    set(next) {
      ({ weight = weight, lines = lines } = next);
      t = prefersReducedMotion() ? 1 : 0;
      t0 = 0;
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      size.disconnect();
      seen.disconnect();
      theme.disconnect();
      for (const [name, fn] of Object.entries(on)) canvas.removeEventListener(name, fn);
    },
  };
}
