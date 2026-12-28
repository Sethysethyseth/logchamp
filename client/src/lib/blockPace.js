import { signedPct } from "./blockView.js";

/* How a block and its lifts stand against the plan, in the same few words everywhere. Pure. */

export const pctText = (v) => signedPct(Math.round(v));
export const topOf = (lift) => (lift.weeks ?? []).reduce((last, w) => w.top ?? last, null);
export const paceWords = (pace) => (!pace ? "No plan" : Math.abs(pace.pct) <= 2 ? "On plan" : pace.pct > 0 ? "Ahead" : "Behind");
