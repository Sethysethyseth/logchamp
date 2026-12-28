import { pullUpPage } from "../../lib/glance.js";
import { liftGain } from "../../lib/liftGain.js";
import { gainBasis, topSetText } from "../../lib/liftWords.js";
import { GainNumber, SparklinePlot } from "../analytics/LiftNumbers.jsx";

const setsOf = (m) => Number(m?.effectiveSets) || 0;
const sameName = (a, b) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();

/* The lift on the platform: its top set, what it gained, its line. */
export function Lift({ ex, onOpen = pullUpPage }) {
  const gain = liftGain(ex);
  const series = Array.isArray(ex.topSetSeries) ? ex.topSetSeries : [];
  return (
    <button type="button" className="glance__box" onClick={onOpen}>
      <i className="glance__edge" aria-hidden="true" />
      <span className="glance__name">
        <span>{ex.name}</span>
      </span>
      <span className="glance__split">
        <span className="glance__big">
          {topSetText({ ...ex, series })}
        </span>
        {gain ? (
          <span className="glance__gain">
            <GainNumber gain={gain} />
          </span>
        ) : null}
      </span>
      <span className="glance__split glance__note">
        <span>top set</span>
        {gain ? <span>{gainBasis(gain, ex)}</span> : null}
      </span>
      {series.length > 1 ? (
        <span className="glance__spark">
          <SparklinePlot series={series} compact inButton />
        </span>
      ) : null}
    </button>
  );
}

/* The figure on the platform: the muscles it is lit for. */
export function Muscles({ rows, picked }) {
  const top = [...rows].sort((a, b) => setsOf(b) - setsOf(a));
  const most = setsOf(top[0]);
  const own = picked == null ? null : top.find((m) => sameName(m.muscle, picked));
  const shown = own ? [own, ...top.filter((m) => m !== own)] : top;
  return (
    <button type="button" className="glance__box" onClick={pullUpPage}>
      <i className="glance__edge" aria-hidden="true" />
      <span className="glance__note">
        Sets a week, most first
      </span>
      {shown.slice(0, 4).map((m, i) => (
        <span key={m.muscle} className="glance__muscle" style={{ "--row": i }}>
          <span>{m.muscle}</span>
          <span className="glance__bar">
            <i style={{ width: `${(setsOf(m) / most) * 100}%` }} />
          </span>
          <b>{setsOf(m).toFixed(1)}</b>
        </span>
      ))}
    </button>
  );
}
