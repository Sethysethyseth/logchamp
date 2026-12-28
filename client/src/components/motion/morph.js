import { prefersReducedMotion } from "../../lib/useReducedMotion.js";

/* One lift growing out of its row, and back into it. The row and the lift's
   page name the same pieces (data-vt); the browser moves one into the other.
   Where it can't, or with reduced motion, the page just changes. */
const can = typeof document !== "undefined" && typeof document.startViewTransition === "function";
let landed = null;
let running = null;

const unmark = () => document.querySelectorAll(".is-picked").forEach((el) => el.classList.remove("is-picked"));

/** `from`: the row (or box) that was tapped. `commit`: the change of page. `back`: it goes back into its row. */
export function morph(from, commit, back = false) {
  if (!can || prefersReducedMotion() || document.hidden) return commit();
  running?.skipTransition();
  const html = document.documentElement;
  const sheet = document.querySelector(".arena-sheet");
  if (sheet) html.style.setProperty("--morph-bg", getComputedStyle(sheet).backgroundColor);
  unmark();
  from?.classList.add("is-picked");
  html.dataset.morph = back ? "leaving" : "in";
  const t = document.startViewTransition(
    () =>
      new Promise((done) => {
        landed = done;
        commit();
        window.setTimeout(done, 500); // the page never came: go on without it
      })
  );
  running = t;
  t.ready.catch(() => {});
  t.finished
    .catch(() => {})
    .finally(() => {
      if (running !== t) return;
      running = null;
      delete html.dataset.morph;
      unmark();
    });
  return undefined;
}

/** The new page is in place. `to`: the row the lift goes back into. */
export function morphLanded(to) {
  if (!landed) return;
  const done = landed;
  landed = null;
  unmark();
  to?.classList.add("is-picked");
  const html = document.documentElement;
  if (html.dataset.morph === "leaving") html.dataset.morph = "back";
  window.setTimeout(done, 24); // one beat for the charts to measure themselves
}
