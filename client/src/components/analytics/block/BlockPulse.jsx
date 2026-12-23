import { CountUp } from "../../motion/CountUp.jsx";
import { MX_DATA_LEAD_MS, MX_STAGGER_MS } from "../../../lib/useCountUp.js";
import { overallPace, setsDonePct, signedPct } from "../../../lib/blockView.js";

function Cell({ label, value, sub, tone, index }) {
  return (
    <div className="ba-pulse__cell">
      <span className="ba-eyebrow">{label}</span>
      <span className={`ba-pulse__num${tone ? ` ba-tone--${tone}` : ""}`}>
        <CountUp text={value} delay={MX_DATA_LEAD_MS + index * MX_STAGGER_MS} />
      </span>
      <span className="ba-pulse__sub">{sub}</span>
    </div>
  );
}

/** Three numbers: against the plan, sets done, and how good past forecasts were. */
export function BlockPulse({ summary }) {
  const pace = overallPace(summary.lifts);
  const { ahead = 0, on = 0, behind = 0, accuracy = null } = summary.outlook ?? {};
  const sets = setsDonePct(summary.days);
  const tone = pace == null ? null : pace.pct > 2 ? "ahead" : pace.pct < -2 ? "behind" : null;
  const split = [ahead && `${ahead} ahead`, on && `${on} on plan`, behind && `${behind} behind`].filter(Boolean);

  return (
    <section className="card ba-sheet ba-pulse" aria-label="How the block is going">
      <Cell
        index={0}
        label="Against plan"
        value={pace == null ? "-" : signedPct(pace.pct)}
        sub={pace == null ? "no planned weights yet" : split.join(", ")}
        tone={tone}
      />
      <Cell
        index={1}
        label="Sets done"
        value={sets == null ? "-" : `${sets}%`}
        sub={sets == null ? "no finished days yet" : "of the days behind you"}
      />
      <Cell
        index={2}
        label="Forecasts"
        value={accuracy == null ? "-" : `${accuracy.inRange}/${accuracy.calls}`}
        sub={accuracy == null ? "none to check yet" : `landed, off by ${accuracy.meanErrorPct}%`}
      />
    </section>
  );
}
