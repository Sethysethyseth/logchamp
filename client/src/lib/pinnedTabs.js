import { useLayoutEffect } from "react";

/**
 * The switch at the top of Analytics and Blocks stays on screen once the page
 * scrolls past it (Seth, Dec 24). CSS does the sticking
 * (analytics-motion.css, .analytics-tabs); this measures what they have to
 * clear, marks them while they are stuck, and tells the page where they end.
 */

const SELECTOR = "[data-pinned-tabs]:not([inert] *)"; // not a page drawn unseen (TabWarm.jsx)
/* The tabs land a fraction of a pixel off on some screens. */
const SLACK = 1.5;

/** Bottom of a sticky bar once it is stuck, 0 when it is hidden or sits at the bottom of the screen. */
function stuckBottom(el) {
  if (!el || el.offsetHeight === 0) return 0;
  const style = getComputedStyle(el);
  if (style.position !== "sticky" || style.visibility === "hidden") return 0;
  return (parseFloat(style.top) || 0) + el.offsetHeight;
}

const pinTop = (tabs) => parseFloat(getComputedStyle(tabs).top) || 0;
/* Not while the page is being arranged, or on a phone held sideways. */
const canStick = (tabs) => getComputedStyle(tabs).position === "sticky";
const isPinned = (tabs) =>
  window.scrollY > 0 &&
  canStick(tabs) &&
  tabs.getBoundingClientRect().top <= pinTop(tabs) + SLACK;

/** Keep `ref`'s tabs under the desktop nav and the in-progress bar, and marked while stuck. */
export function usePinnedTabs(ref) {
  useLayoutEffect(() => {
    const tabs = ref.current;
    if (!tabs) return undefined;
    const nav = document.querySelector("header.nav");
    const bar = document.querySelector(".persistent-workout-bar-wrap");
    let raf = 0;

    const mark = () => {
      raf = 0;
      tabs.toggleAttribute("data-pinned", isPinned(tabs));
    };
    const measure = () => {
      tabs.style.setProperty("--tabs-clear", `${Math.max(stuckBottom(nav), stuckBottom(bar))}px`);
      mark();
    };
    const follow = () => {
      if (!raf) raf = requestAnimationFrame(mark);
    };

    measure();
    const ro = new ResizeObserver(measure);
    for (const el of [nav, bar, document.documentElement]) if (el) ro.observe(el);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", follow);
    };
  }, [ref]);
}

/** Where the page starts to show under the stuck tabs, in px from the top of the screen. 0 without tabs. */
export function pinnedTabsBottom() {
  const tabs = document.querySelector(SELECTOR);
  return tabs ? pinTop(tabs) + (canStick(tabs) ? tabs.offsetHeight : 0) : 0;
}

/** True while the tabs are stuck, so a tap on one comes from somewhere down its page. */
export function tabsPinned() {
  const tabs = document.querySelector(SELECTOR);
  return Boolean(tabs) && isPinned(tabs);
}

/** Where `el` starts in the page. Not its rect: a view is still sliding in when this is asked. */
function pageTop(el) {
  let top = el.offsetTop;
  for (let at = el.offsetParent; at instanceof HTMLElement; at = at.offsetParent) top += at.offsetTop + at.clientTop;
  return top;
}

/** Put the top of `view` right under the stuck tabs. */
export function startUnderTabs(view, behavior = "instant") {
  const gap = 3; // one less than at rest, so the tabs are stuck
  window.scrollTo({ top: Math.max(0, pageTop(view) - pinnedTabsBottom() - gap), behavior });
}
