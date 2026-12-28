import "../../styles/analytics-strength.css";
import "../../styles/analytics-lifts.css";
import { formatEstimate, formatWeight } from "../../lib/weightDisplay.js";

/* How a lift's numbers look wherever one shows: its gain (lib/liftGain.js) and
   its small top-set line. */

/** How a lift's gain (lib/liftGain.js) reads: the signed number and its
    direction. A matched-effort delta is an estimate, so it is whole. */
function gainParts(gain) {
  const format = gain.kind === "effort" ? formatEstimate : formatWeight;
  const size = format(Math.abs(gain.delta));
  if (parseFloat(size) === 0) return { text: "same", dir: "" };
  return gain.delta > 0 ? { text: `+${size}`, dir: " is-up" } : { text: `−${size}`, dir: " is-down" };
}

/** The gain number, signed and coloured. */
export function GainNumber({ gain }) {
  const { text, dir } = gainParts(gain);
  return <b className={`lift-gain${dir}`}>{text}</b>;
}

/** formatWeight minus the unit suffix, for labels whose context already
    carries the unit (endpoint labels, the delta chip's top-set note). */
function bareWeight(n) {
  return formatWeight(n).replace(/ (lbs|kg)$/, "");
}

function paddedRange(min, max) {
  if (min === max) {
    const pad = Math.max(Math.abs(min) * 0.1, 1);
    return { min: min - pad, max: max + pad };
  }
  const span = max - min;
  const pad = span * 0.12;
  return { min: min - pad, max: max + pad };
}

export function SparklinePlot({ series, compact = false, inButton = false }) {
  const first = series[0];
  const last = series[series.length - 1];
  const values = series.map((p) => p.weight);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const { min, max } = paddedRange(rawMin, rawMax);

  const tMin = new Date(series[0].performedAt).getTime();
  const tMax = new Date(series[series.length - 1].performedAt).getTime();
  const tSpan = tMax - tMin || 1;

  const W = 100;
  const H = 40;
  const padX = 4;
  const padY = 6;

  const xOf =
    series.length === 1 ? () => W / 2 : (t) => padX + ((t - tMin) / tSpan) * (W - padX * 2);
  const yOf = (v) => padY + (1 - (v - min) / (max - min)) * (H - padY * 2);

  const points = series.map((p) => {
    const t = new Date(p.performedAt).getTime();
    return `${xOf(t)},${yOf(p.weight)}`;
  });

  const endX = xOf(new Date(last.performedAt).getTime());
  const endY = yOf(last.weight);

  const tip =
    series.length === 1
      ? `1 session: top set ${formatWeight(first.weight)}`
      : `${series.length} sessions: top set ${formatWeight(first.weight)} → ${formatWeight(last.weight)}`;

  /* Direction class colours the end dot with the meaning token (--chart-up /
     --chart-down), never the accent - so a gain reads as a gain on crimson. */
  const dir = last.weight > first.weight ? " st-sparkline--up" : last.weight < first.weight ? " st-sparkline--down" : "";

  return (
    <div
      className={`st-sparkline chart-tip-host${compact ? " st-sparkline--compact" : ""}${dir}`}
      tabIndex={inButton ? undefined : compact ? -1 : 0}
      aria-label={inButton ? undefined : tip}
      data-tip={compact ? undefined : tip}
    >
      {compact ? null : (
        <span className="st-sparkline-val st-sparkline-val--first">
          {series.length > 1 ? bareWeight(first.weight) : null}
        </span>
      )}
      <svg
        className="st-sparkline-svg"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {series.length > 1 ? (
          <>
            <polygon
              className="st-sparkline-area"
              points={`${points.join(" ")} ${endX},${H - padY} ${points[0].split(",")[0]},${H - padY}`}
            />
            <polyline className="st-sparkline-line" points={points.join(" ")} />
          </>
        ) : null}
        {/* End dot as a zero-length round-cap stroke with non-scaling-stroke:
            preserveAspectRatio="none" stretches circle geometry into
            ellipses, but a non-scaling stroke stays round at any width. The
            surface-color ring is a wider stroke layered beneath it. */}
        <path className="st-sparkline-dot-ring" d={`M ${endX} ${endY} l 0.0001 0`} />
        <path className="st-sparkline-dot" d={`M ${endX} ${endY} l 0.0001 0`} />
      </svg>
      {compact ? null : (
        <span className="st-sparkline-val st-sparkline-val--last">{bareWeight(last.weight)}</span>
      )}
    </div>
  );
}
