/**
 * Arena view on a phone: with the room open a tab shows its glance - one
 * answer and one action - and pulling the page up turns that into the full
 * page (Seth, Dec 23). This holds how far along that is and paints it: at first
 * the glance only stretches with the sheet, then it fades out, and only then
 * the page fades in. The two are never on screen together.
 *
 * `raw` is how far the pull is past HOLD, 0 to 1. What shows (`shown`, 0 glance,
 * 1 full page) follows it through one pin: when the scroll stops partway the
 * content finishes to one side while the page itself stays where it was left,
 * and the next scroll carries on from there. The page never scrolls by itself.
 * Every tab's room is the same height, so a tab change keeps `shown` as it is.
 * Plain DOM: styles go straight to the elements, no React per frame.
 */

/* Share of the folding scroll that the change takes. With a workout running
   the tabs rest at the strip, about 0.75: that has to read as the full page. */
const PULL = 0.72;
/* The first share of the pull changes nothing: the page never comes early. */
const HOLD = 0.3;
/* Stopped short of this (half of the whole pull), the glance comes back; past it, the page. */
const TIP = 0.3;
/* The glance is gone by here, and the page starts. */
const OUT_BY = 0.4;
const STILL_MS = 140;
const FINISH_MS = 260;

const clamp01 = (n) => Math.max(0, Math.min(1, n));

/** What shows at `raw`, through the pin [raw, shown] (null: they are the same). */
export function shownAt(raw, pin) {
  const r = clamp01(raw);
  if (!pin || r === 0 || r === 1) return r;
  const [r0, s0] = pin;
  return r <= r0 ? (s0 * r) / r0 : s0 + ((1 - s0) * (r - r0)) / (1 - r0);
}

let mode = "open";
let room = 0;
let pin = null;
let shown = 0;

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function rawNow() {
  if (mode === "tour") return 0;
  if (mode !== "open" || room <= 0) return 1;
  return clamp01((window.scrollY / (room * PULL) - HOLD) / (1 - HOLD));
}

/* How much taller than its resting room the sheet is, in px: the glance fills it. */
const pulledNow = () => (mode === "open" ? Math.round(Math.max(0, Math.min(window.scrollY, room * PULL))) : 0);

/** True while the glance, not the page, is what shows. */
export function glanceShown() {
  return shown < OUT_BY;
}

/* ---------- painting ---------- */

const painted = new WeakMap(); // glance -> what was last painted

function paintOne(glance, force) {
  const page = glance.parentElement?.nextElementSibling;
  if (!(page instanceof HTMLElement)) return;
  const pulled = shown < OUT_BY ? pulledNow() : 0; // not on screen: nothing to stretch
  const key = `${shown}|${pulled}`;
  if (painted.get(glance) === key && !force) return;
  painted.set(glance, key);
  glance.inert = shown >= OUT_BY;
  page.inert = shown < OUT_BY;
  glance.style.setProperty("--pulled", `${pulled}px`);
  glance.style.visibility = shown >= OUT_BY ? "hidden" : "";
  glance.style.opacity = shown > 0 ? String(clamp01(1 - shown / OUT_BY)) : "";
  page.style.opacity = shown >= 1 ? "" : String(clamp01((shown - OUT_BY) / (1 - OUT_BY)));
}

/** Paint every glance under `root` as it stands. `force` paints even what has not changed. */
export function paintGlance(root = document, force = false) {
  if (!root) return;
  if (root instanceof Element && root.matches("[data-glance]")) paintOne(root, force);
  for (const el of root.querySelectorAll("[data-glance]")) paintOne(el, force);
}

/** A page without its glance any more is a plain page. */
export function releaseGlancePage(page) {
  if (!page) return;
  page.inert = false;
  page.style.opacity = "";
}

/* ---------- following the scroll ---------- */

let raf = 0;
let timer = 0;
let touching = false;

function show(next) {
  shown = next;
  paintGlance(); // also when it is the same: the sheet's height may not be
}

function stopFinish() {
  window.cancelAnimationFrame(raf);
  raf = 0;
}

/** Read the scroll now (a route change has just placed it). */
export function syncGlance() {
  stopFinish();
  const raw = rawNow();
  if (raw === 0 || raw === 1) pin = null;
  const next = shownAt(raw, pin);
  if (next > 0 && next < 1 && still()) {
    // No travelling: the page swaps in once, and stays until the scroll says otherwise.
    const side = next >= TIP ? 1 : 0;
    show(side);
    return;
  }
  show(next);
}

function finish() {
  if (touching || shown <= 0 || shown >= 1) return;
  const root = document.documentElement.dataset;
  if (root.tabSwipe != null || root.mxTab != null || root.arenaDrag != null || root.arenaSnap != null) {
    rest();
    return;
  }
  const raw = rawNow();
  if (raw <= 0 || raw >= 1) {
    syncGlance();
    return;
  }
  const from = shown;
  const to = raw >= TIP ? 1 : 0;
  const began = performance.now();
  const step = (now) => {
    const p = clamp01((now - began) / FINISH_MS);
    const at = from + (to - from) * (1 - (1 - p) ** 3);
    pin = [raw, at];
    show(at);
    raf = p < 1 ? window.requestAnimationFrame(step) : 0;
  };
  raf = window.requestAnimationFrame(step);
}

function rest() {
  window.clearTimeout(timer);
  timer = window.setTimeout(finish, STILL_MS);
}

/** The route's stage: its mode, and the px of scroll that fold it. */
export function setGlanceRoom(nextMode, nextRoom) {
  if (nextMode === mode && nextRoom === room) return;
  mode = nextMode;
  room = nextRoom;
  syncGlance();
  paintGlance(document, true);
}

/** Follow the window's scroll while the arena is up. Returns the cleanup. */
export function followGlance() {
  const scroll = () => {
    syncGlance();
    rest();
  };
  const down = () => {
    touching = true;
    stopFinish();
  };
  const up = (e) => {
    touching = e.touches.length > 0;
    if (!touching) rest();
  };
  window.addEventListener("scroll", scroll, { passive: true });
  document.addEventListener("touchstart", down, { passive: true });
  document.addEventListener("touchend", up, { passive: true });
  document.addEventListener("touchcancel", up, { passive: true });
  return () => {
    stopFinish();
    window.clearTimeout(timer);
    window.removeEventListener("scroll", scroll);
    document.removeEventListener("touchstart", down);
    document.removeEventListener("touchend", up);
    document.removeEventListener("touchcancel", up);
    touching = false;
    pin = null;
  };
}

/** After an edit: the page that was just changed stays in view. */
export function keepPageUp() {
  window.requestAnimationFrame(() => {
    if (document.querySelector("[data-glance]") && window.scrollY < room * PULL) pullUpPage();
  });
}

/** A tap that asks for the full page: pull it up. */
export function pullUpPage() {
  window.scrollTo({ top: Math.ceil(room * PULL) + 1, behavior: still() ? "auto" : "smooth" });
}
