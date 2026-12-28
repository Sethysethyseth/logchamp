import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatWeight } from "../../lib/weightDisplay.js";
import { LiftGroup } from "../lifts/LiftGroup.jsx";
import { Cascade } from "../motion/Cascade.jsx";
import { GainNumber } from "./LiftNumbers.jsx";

const topOf = (r) => {
  const top = r.st?.topSet;
  if (top) return `${formatWeight(top.weight)}${top.reps != null ? ` × ${formatRepsValue(top.reps)}` : ""}`;
  return r.away == null ? "" : r.away === 0 ? "today" : r.away === 1 ? "yesterday" : `${r.away} days ago`;
};

const rowOf = (r) => ({
  id: r.id,
  name: r.name,
  weight: r.st?.topSet?.weight,
  sub: topOf(r),
  line: (r.st?.topSetSeries ?? []).map((p) => ({ x: new Date(p.performedAt).getTime(), y: p.weight })),
  num: !r.st?.topSet ? (
    <i className="wk-chev" aria-hidden="true" />
  ) : r.gain && Math.round(r.gain.delta) !== 0 ? (
    <GainNumber gain={r.gain} />
  ) : null,
  tag: r.pr ? "record" : null,
});

/** Which lift is moving, and which way. `query`: what is typed in the search, or "". */
export function LiftList({ groups, weeks, query, onOpen }) {
  const group = (title, rows, first) => <LiftGroup title={title} rows={rows.map(rowOf)} first={first} onOpen={onOpen} />;
  const q = query.trim().toLowerCase();
  if (q) {
    const found = groups.all.filter((r) => r.name.toLowerCase().includes(q));
    return found.length ? group("Found", found, 99) : <p className="muted">No lift by that name.</p>;
  }
  return (
    <Cascade>
      {group("Going up", groups.up, 5)}
      {group("Slipping", groups.down, 5)}
      {group("Holding steady", groups.same, 3)}
      {group(`Not in the last ${weeks} weeks`, groups.away, 2)}
    </Cascade>
  );
}
