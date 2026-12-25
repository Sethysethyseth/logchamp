/**
 * Where you are in the What's New tour. A place is "hello", "end" or
 * `{ stop, beat }`: a stop is one thing to score, a beat is one screen of it.
 * Places go by the stop's id, not its number, so a stop that turns up late
 * (the block list was still loading) never moves you.
 *
 * No imports: server/test/lib/tourSteps.test.js runs this file as it is.
 */
export function stopsFor(stops, { arena, blocks }) {
  return stops.filter((s) => (arena || !s.arenaOnly) && (blocks || !s.blocksOnly));
}

const start = (stop) => (stop ? { stop: stop.id, beat: 0 } : null);
const at = (stops, place) => stops.findIndex((s) => s.id === place.stop);

/** The next thing to score: where a score, or the last beat, takes you. */
export function nextStop(stops, place) {
  if (place === "hello") return start(stops[0]) ?? "end";
  if (place === "end") return "end";
  return start(stops[at(stops, place) + 1]) ?? "end";
}

export function nextPlace(stops, place) {
  const stop = typeof place === "object" ? stops[at(stops, place)] : null;
  if (stop && place.beat + 1 < stop.beats.length) return { stop: stop.id, beat: place.beat + 1 };
  return nextStop(stops, place);
}

export function prevPlace(stops, place) {
  if (place === "hello") return "hello";
  if (typeof place === "object" && place.beat > 0) return { stop: place.stop, beat: place.beat - 1 };
  const before = stops[(place === "end" ? stops.length : at(stops, place)) - 1];
  return before ? { stop: before.id, beat: before.beats.length - 1 } : "hello";
}
