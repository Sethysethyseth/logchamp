import "../../styles/analytics-strength.css";
import "../../styles/analytics-lifts.css";
import { liftGain } from "../../lib/liftGain.js";
import { formatEffort } from "../../lib/effortDisplay.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatEstimate, formatWeight } from "../../lib/weightDisplay.js";
import { StrengthEmptyGhost } from "./EmptyStateGhosts.jsx";
import { GearIcon } from "./GearIcon.jsx";
import { LineHistoryChart } from "./LineHistoryChart.jsx";

/**
 * Strength rows, the picked lift, and the shared sparkline: top-set weight per
 * session via topSetSeries (N2) - the weight actually lifted, whole numbers,
 * never decimal e1RM. Mark spec per the signed July 9 mock: 2px accent line
 * (round join/cap), 10% accent wash under the line, ringed end dot on the
 * latest point, 40px plot. Single series per row, so no legend box - the
 * flanking first/last endpoint values are the labels. The one gain number per
 * lift comes from lib/liftGain.js.
 */

/** How a lift's gain (lib/liftGain.js) reads: the signed number and its
    direction. A matched-effort delta is an estimate, so it is whole. */
function gainParts(gain) {
  const format = gain.kind === "effort" ? formatEstimate : formatWeight;
  const size = format(Math.abs(gain.delta));
  if (parseFloat(size) === 0) return { text: "same", dir: "" };
  return gain.delta > 0 ? { text: `+${size}`, dir: " is-up" } : { text: `−${size}`, dir: " is-down" };
}

/** The gain number, signed and coloured. Exercises rows use it too. */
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

function buildTrendRows(perExercise) {
  const list = Array.isArray(perExercise) ? perExercise : [];
  // Preserve caller order - Strength trends partition owns sort (abs matched-
  // effort delta). Do not re-sort by raw top-set weight delta here.
  return list
    .map((ex) => ({ ...ex, series: Array.isArray(ex.topSetSeries) ? ex.topSetSeries : [] }))
    .filter((ex) => ex.series.length > 0 || ex.topSet != null);
}

/** A lift's heaviest set in range: "170 lbs × 8". */
export function topSetText(ex) {
  const set = ex.topSet ?? ex.series[ex.series.length - 1];
  if (!set) return null;
  return set.reps != null ? `${formatWeight(set.weight)} × ${formatRepsValue(set.reps)}` : formatWeight(set.weight);
}

function sessionsNote(series) {
  return series.length === 1 ? "1 session" : "not enough data";
}

/** One lift: picture, name and top set, ONE gain number, and its top-set
    graph. A button - it picks the lift for the section head and the arena. */
function LiftRow({ ex, index, pressed, onPick }) {
  const { series } = ex;
  const gain = liftGain(ex);
  const parts = gain ? gainParts(gain) : null;
  const top = topSetText(ex);
  const graphed = series.length > 1;
  const trend = ex.matchedEffortTrend;

  const spoken = [
    ex.name,
    top ? `top set ${top}` : null,
    parts ? `${parts.text} ${gain.kind === "effort" ? "same effort" : "top set"}` : null,
    gain?.kind === "effort" && trend?.sessions ? `over ${trend.sessions} matched sessions` : null,
    graphed
      ? `${series.length} sessions, top set ${formatWeight(series[0].weight)} to ${formatWeight(series[series.length - 1].weight)}`
      : sessionsNote(series),
  ]
    .filter(Boolean)
    .join(", ");

  /* --row staggers the graph's draw (analytics-motion.css). */
  return (
    <button
      type="button"
      className="lift-row"
      aria-pressed={pressed}
      aria-label={spoken}
      style={{ "--row": index }}
      onClick={() => onPick(ex.exerciseId)}
    >
      <GearIcon name={ex.name} weight={ex.topSet?.weight ?? series[series.length - 1]?.weight} />
      <span className="lift-row__name">
        <span className="lift-row__title">{ex.name}</span>
        {top ? <span className="lift-row__top">{top}</span> : null}
      </span>
      <span className="lift-row__graph">
        {graphed ? (
          <SparklinePlot series={series} inButton />
        ) : (
          <span className="muted small">{sessionsNote(series)}</span>
        )}
      </span>
      <span className="lift-row__gain">
        {gain ? <GainNumber gain={gain} /> : null}
        {gain?.kind === "top" ? <span className="lift-row__kind">top set</span> : null}
      </span>
    </button>
  );
}

/** What a gain is measured against: "same effort, 2 reps left" ("same effort, 8 RPE" when it was logged in RPE) or "top set". */
export function gainBasis(gain, ex) {
  if (gain?.kind !== "effort") return "top set";
  const { rir, effortUnit } = ex.matchedEffortTrend ?? {};
  if (rir != null && effortUnit === "rpe") return `same effort, ${formatEffort({ rir, effortUnit })}`;
  return rir == null ? "same effort" : `same effort, ${formatRepsValue(rir)} ${Number(rir) === 1 ? "rep" : "reps"} left`;
}

/** The picked lift, large, above the Strength trends card. */
export function PickedLift({ ex }) {
  const series = Array.isArray(ex.topSetSeries) ? ex.topSetSeries : [];
  const gain = liftGain(ex);
  const best = ex.e1rmTrend?.best;

  return (
    <div className="picked-lift">
      <h3 className="picked-lift__name" title={ex.name}>
        {ex.name}
      </h3>
      <div className="picked-lift__figures">
        <span className="picked-lift__top">{topSetText({ ...ex, series })}</span>
        <span className="picked-lift__gain">
          {gain ? (
            <>
              <span>
                <GainNumber gain={gain} />
              </span>
              <span className="muted small">{gainBasis(gain, ex)}</span>
            </>
          ) : (
            <span className="muted small">{sessionsNote(series)}</span>
          )}
        </span>
      </div>
      <p className="muted small picked-lift__best">
        {best != null ? `Best e1RM ${formatEstimate(best)}` : "Best e1RM: not enough data"}
      </p>
      <LineHistoryChart
        key={ex.exerciseId}
        points={series.map((p) => ({ at: p.performedAt, value: p.weight }))}
        format={formatWeight}
        label={`${ex.name} top set by session`}
      />
    </div>
  );
}

/**
 * @param {object} props
 * @param {Array} props.perExercise - main/noteworthy rows (caller-ordered)
 * @param {React.ReactNode} [props.betweenRows] - e.g. singles collapse chip
 * @param {Array} [props.afterPerExercise] - rows after betweenRows (expanded singles)
 * @param {string|null} [props.pickedId] - exerciseId of the pressed row
 * @param {(exerciseId: string) => void} props.onPick
 */
export function StrengthTrendChart({
  perExercise,
  betweenRows = null,
  afterPerExercise = null,
  pickedId = null,
  onPick,
}) {
  const rows = buildTrendRows(perExercise);
  const afterRows = buildTrendRows(afterPerExercise);

  if (rows.length === 0 && afterRows.length === 0) {
    return (
      <div className="stack analytics-empty-surface">
        <StrengthEmptyGhost />
        <p className="analytics-unlock" style={{ margin: 0 }}>
          Two sessions of the same lift unlock its trend.
        </p>
      </div>
    );
  }

  const renderRow = (ex, i) => (
    <LiftRow key={ex.exerciseId} ex={ex} index={i} pressed={ex.exerciseId === pickedId} onPick={onPick} />
  );

  return (
    <div className="st-chart stack">
      <p className="muted small st-chart__key">Green is what you gained at the same effort.</p>
      {rows.length > 0 ? <div className="lift-rows">{rows.map(renderRow)}</div> : null}
      {betweenRows}
      {afterRows.length > 0 ? <div className="lift-rows">{afterRows.map(renderRow)}</div> : null}
    </div>
  );
}
