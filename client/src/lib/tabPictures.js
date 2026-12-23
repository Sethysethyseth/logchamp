/**
 * Tab changes show the real page, not a placeholder (Seth, Dec 23). A copy of
 * each tab's page is kept as you leave it; the next sideways drag toward that
 * tab carries the copy in under the finger, and the live page takes over once
 * it has its data. Also the stagger both kinds of tab change share: the page's
 * rows trail the finger, lower ones further behind, and close up as it lands.
 * Plain DOM, no React. Copies live in memory only.
 */

const pictures = new Map();
let drops = 0;
let arriving = false;

/** Keep a copy of `el`'s children as the picture of the tab at `path`. False when it is not fit to show. */
export function keepTabPicture(path, el) {
  if (!el || el.querySelector(".skeleton, .skeleton__block, .card.error")) return false; // half loaded, or failed: keep the older one
  if (el.querySelector("[data-tab-view]")) return false; // on a view the tab does not open on: coming back shows another
  const copy = el.cloneNode(true);
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  const from = el.querySelectorAll("canvas");
  copy.querySelectorAll("canvas").forEach((canvas, i) => {
    if (!from[i].width || !from[i].height) return;
    canvas.getContext("2d")?.drawImage(from[i], 0, 0); // a cloned canvas is blank
  });
  pictures.set(path, copy);
  return true;
}

export function tabPicture(path) {
  return pictures.get(path) ?? null;
}

/** Settings or workouts changed, or someone else signed in: no old page may show. */
export function dropTabPictures() {
  pictures.clear();
  drops += 1;
}
/** Goes up with every drop, so TabWarm knows to draw them again. */
export const tabPictureDrops = () => drops;

/** True while a page takes over from its picture: its numbers are already on screen, so they do not roll. */
export function pictureArriving() {
  return arriving;
}
export function setPictureArriving(next) {
  arriving = Boolean(next);
}

/* How far the lowest row on screen trails, as a share of the width. */
export const TRAIL = 0.45;
const MAX_ROWS = 16;

/** The rows of a page that are on screen: [{ el, at }], `at` = 0 at the first, 1 at the bottom of the screen. */
export function trailRows(page) {
  const vh = window.innerHeight;
  const glance = page?.querySelector(".glance");
  let rows = page ? [...(glance && !glance.inert ? glance : page).children] : [];
  for (let depth = 0; depth < 6; depth += 1) {
    let split = false;
    rows = rows.flatMap((el) => {
      const r = el.getBoundingClientRect();
      if (r.height < vh * 0.3 || el.children.length === 0) return [el];
      split = true;
      return [...el.children];
    });
    if (!split) break;
  }
  const seen = [];
  for (const el of rows) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.bottom > 0 && r.top < vh && el instanceof HTMLElement) seen.push({ el, top: r.top });
    if (seen.length === MAX_ROWS) break;
  }
  if (!seen.length) return seen;
  const first = Math.min(...seen.map((s) => s.top));
  return seen.map(({ el, top }) => ({ el, at: Math.min(1, (top - first) / Math.max(1, vh - first)) }));
}

const ENTRANCES = new Set(["mx-rise", "mx-fade", "mx-axis-in-left", "mx-axis-in-right", "ax-title-wipe", "glance-fill"]);

/** The page is already on screen as its picture: skip its fade and rise, and let its bars fill from empty. */
export function settleEntrance(page) {
  if (!page || typeof page.getAnimations !== "function") return;
  for (const a of page.getAnimations({ subtree: true })) {
    if (ENTRANCES.has(a.animationName)) a.finish();
    else if (a.animationName === "mx-charge" || a.animationName === "ax-charge-up") {
      if (a.playState !== "paused") a.currentTime = 0;
    }
  }
}
