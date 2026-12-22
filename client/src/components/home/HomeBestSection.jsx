import { useEffect, useRef } from "react";
import { gearFor } from "../../lib/liftGear.js";
import { newBest } from "../../lib/newBest.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { formatEstimate, formatWeight } from "../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { readAccent } from "../arena/accent.js";
import { BEST_TURN, gearLayer, paintLayer } from "../arena/room/gear.js";
import { blit, makePix, rampFor } from "../arena/room/pix.js";
import { drawRoom, GS, lights, seat, upscale } from "../arena/room/room.js";
import { HomeSectionCard } from "./HomeSectionCard.jsx";
import "../../styles/home-best.css";

const ROWS = 54; // the picture's height in room pixels
const LAND_MS = 800;
const TURN_DEG = 0.6; // per css px, as on the arena's platform
const REST_MS = 140;
/* A barbell lift shows the bar itself: the rack and the bench are too tall for this cut. */
const BAR = new Set(["bench", "incline", "decline", "rack", "stand", "floor"]);
const TALL = new Set(["pulldown", "row", "belt", "peg"]);

/** The record's gear on a canvas: lands when first seen, turns under a sideways drag. */
function createShow(canvas, { kind, weight, unit }) {
  const g = canvas.getContext("2d");
  const bar = BAR.has(kind);
  const zoom = TALL.has(kind) ? 0.78 : undefined;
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
    drawRoom(pics.room, s, { power });
    upscale(pics.fine, pics.room);
    const layer = { kind: bar ? "floor" : kind, weight, unit, t, seat: s, power, fast: fast || t < 1 };
    paintLayer(pics.fine, gearLayer(bar ? { ...layer, turn: BEST_TURN } : layer));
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

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(settle);
    size.disconnect();
    seen.disconnect();
    theme.disconnect();
    for (const [name, fn] of Object.entries(on)) canvas.removeEventListener(name, fn);
  };
}

const dayLabel = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** "New best": the last 7 days' newest record, its gear on the arena floor. Off unless switched on in Edit Home. */
export function HomeBestSection({ report }) {
  const best = report.status === "ready" ? newBest(report.current?.prs) : null;
  const canvasRef = useRef(null);
  const unit = loadWeightUnit();
  const name = best?.name;
  const weight = best?.weight;
  useEffect(() => {
    if (!name) return undefined;
    return createShow(canvasRef.current, { kind: gearFor(name), weight, unit: unit === "kg" ? "kg" : "lb" });
  }, [name, weight, unit]);
  if (!best) return null;

  return (
    <HomeSectionCard id="best" title="New best" aside={dayLabel(best.at)}>
      <canvas
        ref={canvasRef}
        className="home-best__show"
        role="img"
        aria-label={`${best.name}, ${formatWeight(best.weight)} on the arena floor`}
        data-no-tab-swipe=""
      />
      <div className="home-best__body">
        <p className="home-best__set">
          <span className="home-best__big">
            {formatWeight(best.weight)}
            {best.reps == null ? "" : ` × ${formatRepsValue(best.reps)}`}
          </span>
          {best.e1rm == null ? null : <span className="muted small">e1RM {formatEstimate(best.e1rm)}</span>}
        </p>
        <p className="home-best__note muted small">
          {best.name}
          {best.more > 0 ? `. ${best.more} more ${best.more === 1 ? "record" : "records"} in the last 7 days` : ""}
        </p>
      </div>
    </HomeSectionCard>
  );
}
