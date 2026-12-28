import { muscleWeeks, trainedAgo } from "../../lib/muscleWeeks.js";
import "../../styles/analytics-muscles.css";

/** One decimal, dropped when zero: the panel's columns are narrow. */
function fmtShort(n) {
  return Number(n).toFixed(1).replace(/\.0$/, "");
}

/** One muscle, week by week: every set, and the hard ones in front. */
export function MusclePanel({ muscle }) {
  const { title, columns } = muscleWeeks(muscle.series);
  const ago = trainedAgo(muscle.daysSinceLast);
  const hasEffort = columns.some((c) => c.stimulating !== null);
  return (
    <div className="mv-panel">
      <div className="mv-panel__head">
        <span>{title}</span>
        {ago ? <span>{ago}</span> : null}
      </div>
      <ol className={`mv-cols${columns.length > 8 ? " mv-cols--dense" : ""}`}>
        {columns.map((c) => {
          const showStim = hasEffort && c.stimulating !== null;
          return (
            <li key={c.key} className="mv-col">
              <span className="visually-hidden">
                {`${c.label}: ${fmtShort(c.effective)} effective`}
                {showStim ? `, ${fmtShort(c.stimulating)} stimulating` : ""}
              </span>
              <span
                className={`mv-col__value${showStim ? " mv-col__value--stim" : ""}`}
                aria-hidden="true"
              >
                {fmtShort(showStim ? c.stimulating : c.effective)}
              </span>
              <span className="mv-col__plot" aria-hidden="true">
                <span
                  className="mv-col__bar mv-col__bar--effective"
                  style={{ height: `${c.effectiveFrac * 100}%` }}
                />
                {c.stimulatingFrac !== null ? (
                  <span
                    className="mv-col__bar mv-col__bar--stimulating"
                    style={{ height: `${c.stimulatingFrac * 100}%` }}
                  />
                ) : null}
              </span>
              <span className="mv-col__date" aria-hidden="true">
                {c.showLabel ? c.label : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
