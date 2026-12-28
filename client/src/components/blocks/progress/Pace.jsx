import { signedPct } from "../../../lib/blockView.js";

const TONE = { ahead: "up", on: "", behind: "down" };

/** How far a lift is from its plan. */
export function Pace({ lift }) {
  return lift.status ? <span className={`bv-pace is-${TONE[lift.status]}`}>{signedPct(lift.pace)}</span> : null;
}
