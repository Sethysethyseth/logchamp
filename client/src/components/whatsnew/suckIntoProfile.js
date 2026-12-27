import { navTarget, pingIcon } from "../motion/pixelScatter.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";

const MS = 900;
const FRAMES = 36;
const WIND_UP = 0.24; // the share of the time he strains against it

/**
 * Hiding the sunshine: his head strains back, then goes down the drain into
 * the Profile tab - longer and thinner the faster it goes - and the tab pops.
 * A copy on <body> does the flying, so the real one can already be gone.
 */
export function suckIntoProfile(face) {
  const to = navTarget("/profile");
  const from = face?.getBoundingClientRect();
  if (!to || !from?.width || prefersReducedMotion()) return;

  const x0 = from.left + from.width / 2;
  const y0 = from.top + from.height / 2;
  const dx = to.x - x0;
  const dy = to.y - y0;
  /* Bows out to one side on the way, never off the screen. */
  const bx = Math.min(window.innerWidth - 40, x0 + dx * 0.75);
  const by = y0 + dy * 0.15;
  const at = (t) => [
    (1 - t) ** 2 * x0 + 2 * (1 - t) * t * bx + t * t * to.x,
    (1 - t) ** 2 * y0 + 2 * (1 - t) * t * by + t * t * to.y,
  ];

  const frames = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const p = i / FRAMES;
    if (p < WIND_UP) {
      const w = p / WIND_UP;
      const shake = Math.sin(w * Math.PI * 7) * 7 * w;
      return { transform: `translate(0px, ${(-5 * w).toFixed(1)}px) rotate(${shake.toFixed(1)}deg) scale(${(1 + 0.18 * w).toFixed(3)})` };
    }
    const t = ((p - WIND_UP) / (1 - WIND_UP)) ** 2.4;
    const [x, y] = at(t);
    const [nx, ny] = at(Math.min(1, t + 0.02));
    /* Chin first: his long axis turns to point down the drain. */
    const turn = Math.min(1, t * 6);
    const angle = t >= 0.98 ? 0 : (Math.atan2(ny - y, nx - x) * 180) / Math.PI - 90;
    const size = 1.18 * (1 - t) + 0.12;
    const pull = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 1.1;
    return {
      transform: `translate(${(x - x0).toFixed(1)}px, ${(y - y0).toFixed(1)}px) rotate(${(angle * turn).toFixed(1)}deg) scale(${(size * (1 - pull * 0.35)).toFixed(3)}, ${(size * (1 + pull)).toFixed(3)})`,
    };
  });

  const ghost = face.cloneNode();
  ghost.removeAttribute("class");
  ghost.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;z-index:1400;pointer-events:none`;
  document.body.appendChild(ghost);
  const done = () => {
    ghost.remove();
    pingIcon(to.icon);
  };
  ghost.animate(frames, { duration: MS, easing: "linear", fill: "forwards" }).finished.then(done, done);
}
