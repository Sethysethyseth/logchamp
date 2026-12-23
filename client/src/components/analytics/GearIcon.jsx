import { useEffect, useRef } from "react";
import { useGear } from "../../lib/customGear.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { readAccent } from "../arena/accent.js";
import { gearIcon, ICON_H, ICON_W } from "../arena/room/gear.js";
import { blit, rampFor } from "../arena/room/pix.js";
import "../../styles/analytics-lifts.css";

/* Every icon on the page shares one theme watcher, one visibility watcher and
   one draw queue. Tracing is the slow part, so only icons near the screen are
   drawn, two a frame, and each picture is kept by kind + weight + ramp. */
const DRAWS_PER_FRAME = 2;
const CACHE_MAX = 200;

const icons = new Map(); // canvas -> { kind, weight, unit, near, drawn }
const queue = new Set();
const cache = new Map();
let ramp = null; // { key, words }
let raf = 0;
let rampRaf = 0;
let seen = null;
let unwatch = null;

function readRamp() {
  const accent = readAccent();
  return { key: accent.join(), words: rampFor(accent) };
}

const wantedKey = (icon) => `${icon.kind}|${icon.weight}|${icon.unit}|${ramp.key}`;

function draw(canvas, icon) {
  const key = wantedKey(icon);
  const g = canvas.getContext("2d");
  let image = cache.get(key);
  if (!image) {
    if (cache.size >= CACHE_MAX) cache.clear();
    image = g.createImageData(ICON_W, ICON_H);
    blit(gearIcon(icon.kind, icon.weight, icon.unit), image, ramp.words);
    cache.set(key, image);
  }
  g.putImageData(image, 0, 0);
  icon.drawn = key;
}

function pump() {
  raf = 0;
  if (!ramp) ramp = readRamp();
  let done = 0;
  for (const canvas of queue) {
    if (done >= DRAWS_PER_FRAME) break;
    queue.delete(canvas);
    const icon = icons.get(canvas);
    if (!icon) continue;
    draw(canvas, icon);
    done += 1;
  }
  if (queue.size) raf = requestAnimationFrame(pump);
}

function enqueue(canvas) {
  const icon = icons.get(canvas);
  if (!icon?.near || (ramp && icon.drawn === wantedKey(icon))) return;
  queue.add(canvas);
  if (!raf) raf = requestAnimationFrame(pump);
}

function recolour() {
  if (rampRaf) return;
  rampRaf = requestAnimationFrame(() => {
    rampRaf = 0;
    const next = readRamp();
    if (next.key === ramp?.key) return;
    ramp = next;
    for (const canvas of icons.keys()) enqueue(canvas);
  });
}

function watchTheme() {
  const mo = new MutationObserver(recolour);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-palette", "class", "style"],
  });
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  mq?.addEventListener("change", recolour);
  return () => {
    mo.disconnect();
    mq?.removeEventListener("change", recolour);
    cancelAnimationFrame(rampRaf);
    rampRaf = 0;
  };
}

function mount(canvas, icon) {
  if (!unwatch) {
    /* The theme may have changed while nothing was watching. */
    ramp = null;
    unwatch = watchTheme();
    if (typeof IntersectionObserver !== "undefined") {
      seen = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const found = icons.get(entry.target);
            if (!found) continue;
            found.near = entry.isIntersecting;
            if (found.near) enqueue(entry.target);
            else queue.delete(entry.target);
          }
        },
        { rootMargin: "200px 0px" }
      );
    }
  }
  icons.set(canvas, { ...icon, near: !seen, drawn: null });
  if (seen) seen.observe(canvas);
  else enqueue(canvas);
  return () => {
    seen?.unobserve(canvas);
    icons.delete(canvas);
    queue.delete(canvas);
    if (icons.size) return;
    seen?.disconnect();
    seen = null;
    unwatch?.();
    unwatch = null;
    cancelAnimationFrame(raf);
    raf = 0;
  };
}

/** The lift's equipment as a small pixel picture, or a given `kind` of gear. Decorative. */
export function GearIcon({ name, weight, kind: given }) {
  const ref = useRef(null);
  const named = useGear(name);
  const kind = given ?? named;
  const load = Number(weight) || 0;
  const unit = loadWeightUnit();

  useEffect(() => mount(ref.current, { kind, weight: load, unit }), [kind, load, unit]);

  return <canvas ref={ref} className="gear-icon" width={ICON_W} height={ICON_H} aria-hidden="true" />;
}
