/**
 * Arena view: changing tab never moves the page's top edge (Seth, Dec 23:
 * swiping between the tabs while reading must not pull the room back down).
 * ArenaStage records, on leaving a page, how much of the room was showing;
 * RouteTransition starts the next page at the scroll that shows the same.
 * Folded stays folded, half open stays half open, open stays open. Scrolling
 * up brings the room back. No DOM, no React.
 */

let shown = Infinity;
let open = 0;
let room = 0;

/** Px of room left above the page being left. Infinity = all of it. */
export function noteArenaEdge(px) {
  shown = px > 0 ? px : 0;
}

/** The current route's open room in px, and the scroll that folds it (0 when it has no open room). */
export function setArenaFoldRoom(foldPx, openPx = 0) {
  room = foldPx > 0 ? foldPx : 0;
  open = openPx > 0 ? openPx : 0;
}

/** Where a newly opened page starts: with the same share of room showing as the last page left. */
export function arenaArrivalScroll() {
  if (!room) return 0;
  return Math.round(Math.max(0, Math.min(room, open - shown)));
}
