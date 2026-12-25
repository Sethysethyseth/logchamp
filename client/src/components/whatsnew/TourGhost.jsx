import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { isGhostRoute } from "../../lib/tourGhost.js";
import "../../styles/tour-ghost.css";

/** Which corner it haunts: "bottom-right", "bottom-left", "top-right" or "top-left". */
export const TOUR_GHOST_CORNER = "bottom-right";

/* A focused text field means the phone keyboard is up. */
const TEXT_FIELD =
  'textarea, [contenteditable=""], [contenteditable="true"], input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="radio"], [type="range"], [type="reset"], [type="submit"])';
function subscribeFocus(fn) {
  document.addEventListener("focusin", fn);
  document.addEventListener("focusout", fn);
  return () => {
    document.removeEventListener("focusin", fn);
    document.removeEventListener("focusout", fn);
  };
}
const typing = () => Boolean(document.activeElement?.matches(TEXT_FIELD));

/* A 10 x 11 pixel ghost. The eyes sit left of centre: it looks into the page
   from the half that shows (mirrored for the left edge). */
const BODY = [
  "...####...",
  ".########.",
  ".########.",
  "##########",
  "##########",
  "##########",
  "##########",
  "##########",
  "##########",
  "##.####.##",
  "#...##...#",
];
const PIXELS = BODY.flatMap((row, y) =>
  [...row.matchAll(/#+/g)].map((run) => ({ x: run.index, y, width: run[0].length }))
);
const EYES = [2, 5];

const pixels = () => PIXELS.map((p) => <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={p.width} height={1} />);

/**
 * The way back into the tour, for someone who bailed on it. It keeps itself
 * off the logging pages and away from the keyboard. The caller renders it only
 * when logged in, haunted (`useTourHaunted`), with no tour open and no loader
 * crown in play.
 */
export function TourGhost({ onOpen }) {
  const { pathname } = useLocation();
  const keyboardUp = useSyncExternalStore(subscribeFocus, typing);

  if (keyboardUp || !isGhostRoute(pathname)) return null;

  return (
    <button
      type="button"
      className={`tour-ghost tour-ghost--${TOUR_GHOST_CORNER}`}
      aria-label="Back to What's New"
      onClick={onOpen}
    >
      <span className="tour-ghost__lean">
        <span className="tour-ghost__bob">
          <svg className="tour-ghost__art" viewBox="-0.5 -0.5 11 12" shapeRendering="crispEdges" aria-hidden="true">
            <g className="tour-ghost__edge">{pixels()}</g>
            <g className="tour-ghost__body">{pixels()}</g>
            <g className="tour-ghost__eyes">
              {EYES.map((x) => (
                <rect key={x} x={x} y={3} width={2} height={3} />
              ))}
            </g>
          </svg>
        </span>
      </span>
    </button>
  );
}
