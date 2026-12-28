import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";

/** What changed comes in from the side you tapped toward. `at` is its place in the row of tabs. */
export function useSlideIn(at) {
  const ref = useRef(null);
  const was = useRef(at);
  useLayoutEffect(() => {
    if (was.current === at) return undefined;
    const x = at > was.current ? 36 : -36;
    was.current = at;
    if (prefersReducedMotion() || !ref.current?.animate) return undefined;
    /* Clipped while it moves (shell-motion.css), so it never makes the page wider than the phone. */
    const html = document.documentElement;
    html.dataset.slide = "";
    const a = ref.current.animate(
      [
        { opacity: 0, transform: `translateX(${x}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 380, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
    );
    const over = () => delete html.dataset.slide;
    a.finished.then(over, () => {});
    return () => {
      over();
      a.cancel();
    };
  }, [at]);
  return ref;
}
