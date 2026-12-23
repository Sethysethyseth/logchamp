/**
 * Arena view on a phone: with the room open a tab shows its glance - one
 * answer and one action - and pulling the page up turns that into the full
 * page (Seth, Dec 23). This holds how far along that is and paints it.
 *
 * `raw` is the scroll as a share of the pull. What shows (`shown`, 0 glance,
 * 1 full page) follows it through one pin: when the scroll stops partway the
 * content finishes to one side while the page itself stays where it was left,
 * and the next scroll carries on from there. The page never scrolls by itself.
 * Every tab's room is the same height, so a tab change keeps `shown` as it is.
 * Plain DOM: styles go straight to the elements, no React per frame.
 */

/* Share of the folding scroll that the change takes. With a workout running
   the tabs rest at the strip, about 0.75: that has to read as the full page. */
const PULL = 0.72;
/* Stopped short of this, the glance comes back; past it, the page. */
export const TIP = 0.3;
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
  return clamp01(window.scrollY / (room * PULL));
}

/** True while the glance, not the page, is what shows. */
export function glanceShown() {
  return shown < 0.5;
}

/* ---------- painting ---------- */

/* Per glance: the pairs [glance piece, dx, dy, scale] that travel, and what was last painted. */
const painted = new WeakMap();

const clearPieces = (glance, page) => {
  for (const el of glance.querySelectorAll("[data-g]")) {
    el.style.transform = "";
    el.style.opacity = "";
  }
  for (const el of glance.querySelectorAll("[data-x]")) el.style.opacity = "";
  for (const el of page.querySelectorAll("[data-f-off]")) el.removeAttribute("data-f-off");
};

/* Where each shared piece rests on the full page, from where the glance has
   it. Both scroll together, so the way between them never changes. One that
   would land behind the bottom nav just fades. */
function measure(glance, page) {
  clearPieces(glance, page);
  const nav = document.querySelector(".bottom-nav")?.offsetHeight ?? 0;
  const left = mode === "open" ? room * PULL * (1 - rawNow()) : 0; // px of pull still to come
  const floor = window.innerHeight - nav + left;
  const pairs = [];
  for (const el of glance.querySelectorAll("[data-g]")) {
    const to = page.querySelector(`[data-f="${el.dataset.g}"]`);
    const a = el.getBoundingClientRect();
    const b = to?.getBoundingClientRect();
    if (!b || !b.width || !a.width || b.top > floor - 8) {
      pairs.push({ el, to: null });
      continue;
    }
    pairs.push({
      el,
      to,
      dx: b.left - a.left,
      dy: (b.top + b.bottom - a.top - a.bottom) / 2,
      k: parseFloat(getComputedStyle(to).fontSize) / parseFloat(getComputedStyle(el).fontSize) || 1,
    });
  }
  for (const { to } of pairs) to?.setAttribute("data-f-off", "");
  return pairs;
}

function paintOne(glance, force) {
  const page = glance.parentElement?.nextElementSibling;
  if (!(page instanceof HTMLElement)) return;
  const was = painted.get(glance);
  if (was && was.at === shown && !force) return;
  glance.inert = shown >= 0.5;
  page.inert = shown < 0.5;
  glance.style.visibility = shown >= 1 ? "hidden" : "";
  if (shown <= 0 || shown >= 1) {
    if (!was || was.pairs || force) clearPieces(glance, page);
    page.style.opacity = shown <= 0 ? "0" : "";
    painted.set(glance, { at: shown, pairs: null });
    return;
  }
  const pairs = (!force && was?.pairs) || measure(glance, page);
  const ease = shown * shown * (3 - 2 * shown);
  const out = String(clamp01(1 - shown / 0.45));
  for (const { el, to, dx, dy, k } of pairs) {
    if (to) el.style.transform = `translate(${dx * ease}px, ${dy * ease}px) scale(${1 + (k - 1) * ease})`;
    else el.style.opacity = out;
  }
  for (const el of glance.querySelectorAll("[data-x]")) el.style.opacity = out;
  page.style.opacity = String(clamp01((shown - 0.4) / 0.6));
  painted.set(glance, { at: shown, pairs });
}

/** Paint every glance under `root` as it stands. `force` measures again. */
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
  for (const el of page.querySelectorAll("[data-f-off]")) el.removeAttribute("data-f-off");
}

/* ---------- following the scroll ---------- */

let raf = 0;
let timer = 0;
let touching = false;

function show(next) {
  if (next === shown) return;
  shown = next;
  paintGlance();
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
