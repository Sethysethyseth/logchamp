import { CROWN as BOARD } from "../arena/room/pix.js";
import { CROWN as BRAND } from "./crownIntroEngine.js";

/* One rect per run of lit cells in a row. */
const runsOf = (grid) =>
  grid.flatMap((row, y) => [...row.matchAll(/#+/g)].map((m) => ({ x: m.index, y, w: m[0].length })));

const ART = {
  brand: { w: BRAND[0].length, h: BRAND.length, runs: runsOf(BRAND) },
  board: { w: BOARD[0].length, h: BOARD.length, runs: runsOf(BOARD), tip: true },
};
/* The brightest of the arena's nine colours (room/pix.js rampFor). */
const TIP = "var(--crown-tip, color-mix(in srgb, white 70%, currentColor))";

/**
 * The crown as crisp square pixels. Colour follows `currentColor`. Two sizes of
 * the same crown, each from the one grid the canvases draw it from:
 * - "brand": the crown intro's, fine enough to be shown big
 * - "board": the one on the arena's scoreboard, with its lit tip
 */
export function PixelCrown({ className = "", art = "brand" }) {
  const { w, h, runs, tip } = ART[art];
  return (
    <svg
      className={className}
      data-crown=""
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
    >
      {runs.map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x}
          y={r.y}
          width={r.w}
          height={1}
          style={tip && r.y === 0 ? { fill: TIP } : undefined}
        />
      ))}
    </svg>
  );
}
