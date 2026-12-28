import { useEffect } from "react";

/** Calls back once `el` is well up the screen, or all of it is on screen (a short one at the very end of a page). */
export function whenSeen(el, seen) {
  const watch = [];
  const stop = () => watch.forEach((io) => io.disconnect());
  const on = (test) => (entries) => {
    if (!entries.some(test)) return;
    stop();
    seen();
  };
  watch.push(new IntersectionObserver(on((e) => e.isIntersecting), { rootMargin: "0px 0px -25% 0px" }));
  watch.push(new IntersectionObserver(on((e) => e.intersectionRatio > 0.98), { threshold: 0.99 }));
  watch.forEach((io) => io.observe(el));
  return stop;
}

/**
 * A chart plays its entrance when it comes on screen, not when the page loads
 * (Seth, Nov 16): under the arena they start below the fold, and had finished
 * charging before anyone saw them. Each `selector` inside `ref` holds its data
 * draw (analytics-motion.css, [data-hold]) until its top is a quarter of the
 * way up the screen. `key`: what is shown; a new one looks for new cards.
 */
export function useHoldUntilSeen(ref, selector, key) {
  useEffect(() => {
    const page = ref.current;
    if (!page || key == null || typeof IntersectionObserver === "undefined") return undefined;
    const stops = [];
    for (const card of page.querySelectorAll(selector)) {
      if (card.hasAttribute("data-seen")) continue;
      card.setAttribute("data-hold", "");
      stops.push(whenSeen(card, () => card.setAttribute("data-seen", "")));
    }
    return () => stops.forEach((stop) => stop());
  }, [ref, selector, key]);
}
