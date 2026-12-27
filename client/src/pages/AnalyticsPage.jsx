import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/analytics-motion.css";
import * as analyticsApi from "../api/analyticsApi.js";
import { SlidingIndicator } from "../components/motion/SlidingIndicator.jsx";
import { Cascade, axisBetween } from "../components/motion/Cascade.jsx";
import { CountUp } from "../components/motion/CountUp.jsx";
import { MX_DATA_LEAD_MS, MX_STAGGER_MS } from "../lib/useCountUp.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { HowCalculatedButton } from "../components/analytics/HowCalculatedButton.jsx";
import { ChartTableToggle } from "../components/analytics/ChartTableToggle.jsx";
import { StatTiles } from "../components/analytics/StatTiles.jsx";
import { MuscleVolumeChart } from "../components/analytics/MuscleVolumeChart.jsx";
import { MuscleVolumeHeatmap } from "../components/analytics/MuscleVolumeHeatmap.jsx";
import { PickedLift, StrengthTrendChart } from "../components/analytics/StrengthTrendChart.jsx";
import { ExercisesView } from "../components/analytics/ExercisesView.jsx";
import {
  hasPlayedEntrance,
  markEntrancePlayed,
  peekAnalytics,
  peekAutoScope,
  peekRuns,
  putAnalytics,
  putAutoScope,
  putRuns,
  setAnalyticsQuiet,
} from "../lib/analyticsSessionCache.js";
import { Meter } from "../components/analytics/Meter.jsx";
import { BalanceScale } from "../components/analytics/BalanceScale.jsx";
import {
  ExecutionEmptyGhost,
  MusclesEmptyGhost,
  StrengthEmptyGhost,
} from "../components/analytics/EmptyStateGhosts.jsx";
import { ScopeNote, ScopeSwitch } from "../components/analytics/block/ScopeSwitch.jsx";
import { AnalyticsGlance, BlockGlance } from "../components/glance/AnalyticsGlance.jsx";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { BlockScopeView } from "../components/analytics/block/BlockScopeView.jsx";
import { localDayRange } from "../lib/dateRange.js";
import { formatEffort } from "../lib/effortDisplay.js";
import { formatRepsValue } from "../lib/repsDisplay.js";
import { loadWeightUnit } from "../lib/weightUnitPref.js";
import { loadAnalyticsWeeks, saveAnalyticsWeeks } from "../lib/analyticsRangePref.js";
import { loadAnalyticsScope, saveAnalyticsScope } from "../lib/analyticsScopePref.js";
import { autoScope, scopeInView, sortRuns } from "../lib/blockView.js";
import { publishArenaFacts } from "../lib/arenaFacts.js";
import { pickedLift, readArenaPick, setArenaPick, subscribeArenaPick } from "../lib/arenaPick.js";
import { formatHonestyNote } from "../lib/honestyNoteCopy.js";
import { formatEstimate, formatWeight } from "../lib/weightDisplay.js";
import { buildExecutionVerdict, formatPlanActual, formatPlannedSummary, formatActualSummary } from "../lib/executionVerdict.js";
import { resetLayoutScreen, setAnalyticsLayout, useLayout } from "../lib/layoutPref.js";
import { EditBoard } from "../components/board/EditBoard.jsx";
import { keepPageUp } from "../lib/glance.js";
import { startUnderTabs, tabsPinned, usePinnedTabs } from "../lib/pinnedTabs.js";
import { hasGlance } from "../lib/glanceFacts.js";
import { EditButton, EditDock } from "../components/board/EditDock.jsx";
import { useLayoutEdit } from "../components/board/useLayoutEdit.js";
import {
  ANALYTICS_TOP_SECTIONS,
  ANALYTICS_VIEW_KEYS,
  ANALYTICS_VIEW_LABELS,
  ANALYTICS_VIEW_SECTIONS,
  setAnalyticsSectionOn,
} from "../lib/screenLayout.js";

const RANGE_PRESETS = [
  { weeks: 2, label: "2 weeks" },
  { weeks: 4, label: "4 weeks" },
  { weeks: 8, label: "8 weeks" },
  { weeks: 12, label: "12 weeks" },
];

/** A muscle untrained this many days gets the warn tint in the volume
    table - two missed weekly slots, deliberately lenient enough not to
    punish a 10-day rotation. */
const STALE_MUSCLE_DAYS = 14;

/** Strength is the first tab, and what a missing or unknown ?view= opens. */
function parseAnalyticsView(searchParams) {
  const raw = searchParams.get("view");
  return ANALYTICS_VIEW_KEYS.includes(raw) ? raw : "strength";
}

/** The view tabs. They follow you down the page (lib/pinnedTabs.js). */
function LayoutViewTabs({ value, onChange }) {
  const pinRef = useRef(null);
  const hostRef = useRef(null);
  usePinnedTabs(pinRef);
  return (
    <div ref={pinRef} className="analytics-tabs" data-pinned-tabs="">
      <div
        ref={hostRef}
        className="analytics-view-tabs mx-slide-host"
        role="group"
        aria-label="Analytics view"
      >
        <SlidingIndicator containerRef={hostRef} activeKey={value} />
        {ANALYTICS_VIEW_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className={`analytics-view-tab${value === key ? " is-active" : ""}`}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          >
            {ANALYTICS_VIEW_LABELS[key] || key}
          </button>
        ))}
      </div>
    </div>
  );
}

const LOCKED_CARDS = Object.values(ANALYTICS_VIEW_SECTIONS)
  .flat()
  .filter((s) => s.locked)
  .map((s) => s.id);

/** Data quality is one switch for every view it appears in. */
const SHARED_NOTES = { quality: "in every view" };

/* Same 1-2 sentence voice as METRIC_INTRO_COPY. */
const HOW_EFFECTIVE_SETS =
  "Each set counts toward a muscle by its fractional attribution from the exercise catalog (a bench set is mostly chest, partly triceps and shoulders). Counted for every set, with or without RIR (RPE counts too: RIR = 10 − RPE).";
const HOW_STIMULATING_SETS =
  "Attribution fraction × a stimulus multiplier from the set's RIR (RPE counts too: RIR = 10 - RPE). Sets closer to failure count for more. Sets logged without RIR or RPE are excluded from this number.";
const HOW_MATCHED_EFFORT =
  "Compares your estimated 1RM only across sets you took at the same RIR (RPE counts too: RIR = 10 − RPE), so progress shows up even when you never max out. Uses the RIR you log most often for this exercise; needs 2 or more sessions at the same RIR.";
const HOW_EXECUTION =
  "Each row shows what you planned vs. what you logged (sets, reps, weight, RIR). Load % = actual weight ÷ planned; Volume % = sets done ÷ sets planned; effort drift = actual RIR − planned (positive = stopped earlier). Sets logged from a template or a block count toward execution.";
const HOW_BALANCE =
  "Push vs. pull and quad vs. hamstring ratios use effective sets summed over the engine's muscle groups (push: chest, shoulders, triceps; pull: lats, middle back, traps, biceps; quads and hamstrings each stand alone). The shaded band is a rough 0.8–1.25 guide, not a prescription.";
const HOW_EFFORT_MATTERS =
  "Two sets of 10 can be worlds apart - one taken to the limit, one with five reps left. RIR (or RPE) is how LogChamp tells them apart, so hard sets count for more than easy ones. Sets logged without it still count toward volume, but cannot feed stimulating sets, matched-effort trends, or execution.";
const EFFORT_RATIONALE_SHORT =
  "Two sets of 10 can be worlds apart - one at the limit, one with five reps left. Effort is how LogChamp tells them apart.";

/** Summary / Exercises API range: local-day ISO datetimes (end of today inclusive).
    "4 weeks" = 28 local days including today. */
function rangeForWeeks(weeks) {
  return localDayRange(weeks * 7);
}

/** 2 / 4 / 8 / 12 weeks. Selects instantly (the body dims while it
    refetches - a critic KEEP); the selected look is one sliding pill. */
function RangeChips({ weeks, onSelect }) {
  const hostRef = useRef(null);
  return (
    <div
      ref={hostRef}
      className="analytics-range-chips mx-slide-host"
      role="group"
      aria-label="Date range"
    >
      <SlidingIndicator containerRef={hostRef} activeKey={weeks} />
      {RANGE_PRESETS.map((preset) => (
        <button
          key={preset.weeks}
          type="button"
          className={`range-chip${preset.weeks === weeks ? " is-active" : ""}`}
          aria-pressed={preset.weeks === weeks}
          onClick={() => onSelect(preset.weeks)}
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}

function TopSetCell({ topSet }) {
  if (!topSet) {
    return <span className="muted small">not enough data</span>;
  }
  return (
    <span>
      {topSet.reps != null
        ? `${formatWeight(topSet.weight)} × ${formatRepsValue(topSet.reps)}`
        : formatWeight(topSet.weight)}
    </span>
  );
}

/** First vs. latest session top-set weight over the range (topSetSeries endpoints). */
function TopSetTrendCell({ series }) {
  if (!Array.isArray(series) || series.length < 2) {
    return <span className="muted small">not enough data</span>;
  }
  const delta = series[series.length - 1].weight - series[0].weight;
  if (delta === 0) {
    return <span>no change</span>;
  }
  const sign = delta > 0 ? "+" : "-";
  return (
    <span>
      {sign}
      {formatWeight(Math.abs(delta))}
    </span>
  );
}

function MatchedEffortCell({ trend }) {
  if (!trend) {
    return <span className="analytics-unlock">log RIR or RPE across 2+ sessions</span>;
  }
  const sign = trend.delta >= 0 ? "+" : "-";
  const whole = Math.round(trend.delta);
  return (
    <span>
      <span className={`lift-gain${whole > 0 ? " is-up" : ""}${whole < 0 ? " is-down" : ""}`}>
        {sign}
        {formatEstimate(Math.abs(trend.delta))}
      </span>{" "}
      <span className="muted small">
        @ {formatEffort({ rir: trend.rir, effortUnit: trend.effortUnit })} ·{" "}
        {trend.sessions} sessions
      </span>
    </span>
  );
}

/** Sessions in range = topSetSeries length (one heaviest-per-session point). */
function sessionsInRange(ex) {
  return Array.isArray(ex.topSetSeries) ? ex.topSetSeries.length : 0;
}

function absMatchedEffortDelta(ex) {
  const trend = ex.matchedEffortTrend;
  if (trend == null || trend.delta == null) return null;
  return Math.abs(trend.delta);
}

/** Noteworthy (>= 2 sessions) first by |matched-effort delta| DESC; ties /
    no-delta keep input order. Singles collapsed only when mixed with
    noteworthy rows. All-single lists render unchanged. */
function partitionStrengthTableRows(perExercise) {
  const list = Array.isArray(perExercise) ? perExercise : [];
  const noteworthy = [];
  const singles = [];
  for (const ex of list) {
    if (sessionsInRange(ex) >= 2) noteworthy.push(ex);
    else if (sessionsInRange(ex) === 1) singles.push(ex);
    else noteworthy.push(ex);
  }

  if (singles.length === 0 || noteworthy.length === 0) {
    return {
      mainRows: singles.length === list.length ? list : [...noteworthy].sort(compareNoteworthyDelta),
      singleRows: [],
      collapseSingles: false,
    };
  }

  return {
    mainRows: [...noteworthy].sort(compareNoteworthyDelta),
    singleRows: singles,
    collapseSingles: true,
  };
}

function compareNoteworthyDelta(a, b) {
  const da = absMatchedEffortDelta(a);
  const db = absMatchedEffortDelta(b);
  if (da == null && db == null) return 0;
  if (da == null) return 1;
  if (db == null) return -1;
  return db - da;
}

function StrengthExerciseTableRow({ ex }) {
  return (
    <tr>
      <td>{ex.name}</td>
      <td>
        <TopSetCell topSet={ex.topSet} />
      </td>
      <td>
        <TopSetTrendCell series={ex.topSetSeries} />
      </td>
      <td>
        <MatchedEffortCell trend={ex.matchedEffortTrend} />
      </td>
    </tr>
  );
}

/** Shared Show/Hide chip for collapsed single-session strength rows (table + chart). */
function StrengthSinglesCollapse({ count, showSingles, onToggle, asTableRow = false }) {
  const label = (
    <>
      <span className="muted small">
        {count} exercise{count === 1 ? "" : "s"} with a single session in this range
      </span>{" "}
      <button
        type="button"
        className="range-chip view-chip"
        aria-expanded={showSingles}
        onClick={onToggle}
      >
        {showSingles ? "Hide" : "Show"}
      </button>
    </>
  );
  if (asTableRow) {
    return (
      <tr className="analytics-singles-row">
        <td colSpan={4}>{label}</td>
      </tr>
    );
  }
  return <div className="analytics-singles-row analytics-singles-row--chart">{label}</div>;
}

const VOLUME_VIEW_OPTIONS = [
  { value: "chart", label: "Bars" },
  { value: "trend", label: "Trend" },
  { value: "table", label: "Table" },
];

/** Shared head for a chart card: title + sub on the left, Chart|Table chips
    on the right. `cardName` is the plain-string title for aria labels (the
    title itself may carry JSX like a how-calculated button). */
function ChartCardHead({ title, cardName, sub, view, onViewChange, toggleOptions }) {
  return (
    <div className="analytics-card-head stack">
      <div className="row">
        <h2>{title}</h2>
        <ChartTableToggle
          value={view}
          onChange={onViewChange}
          cardName={cardName}
          options={toggleOptions}
        />
      </div>
      <p className="muted small analytics-card-sub">{sub}</p>
    </div>
  );
}

export function PerMuscleSection({ perMuscle, granularity, effortCoverage }) {
  const [view, setView] = useState("chart");
  const anyLocked = perMuscle.some((m) => m.stimulatingSets === null);
  return (
    <section className="card analytics-table-card">
      <ChartCardHead
        title="Weekly volume by muscle"
        cardName="Weekly volume by muscle"
        sub={
          <>
            Effective vs. stimulating sets per week over the selected range.{" "}
            <HowCalculatedButton
              title="Effective and stimulating sets"
              copy={`Effective: ${HOW_EFFECTIVE_SETS} Stimulating: ${HOW_STIMULATING_SETS}`}
            />
          </>
        }
        view={view}
        onViewChange={setView}
        toggleOptions={VOLUME_VIEW_OPTIONS}
      />
      {view === "chart" ? (
        <div className="analytics-chart-body">
          <MuscleVolumeChart perMuscle={perMuscle} />
        </div>
      ) : view === "trend" ? (
        <div className="analytics-chart-body">
          <MuscleVolumeHeatmap
            perMuscle={perMuscle}
            granularity={granularity}
            effortCoverage={effortCoverage}
          />
        </div>
      ) : (
        <>
          <div className="table-scroll">
            <table className="data-table analytics-volume-table">
              <thead>
                <tr>
                  <th scope="col">Muscle</th>
                  <th scope="col" className="num">Effective/wk</th>
                  <th scope="col" className="num">Stimulating/wk</th>
                  <th scope="col" className="num">Sessions/wk</th>
                  <th scope="col" className="num">Last trained</th>
                </tr>
              </thead>
              <tbody>
                {perMuscle.map((m) => (
                  <tr key={m.muscle}>
                    <td className="analytics-muscle-name">{m.muscle}</td>
                    <td className="num">{m.effectiveSets}</td>
                    <td className="num">
                      {m.stimulatingSets === null ? (
                        <span className="muted">-</span>
                      ) : (
                        m.stimulatingSets
                      )}
                    </td>
                    <td className="num">{m.frequency}</td>
                    <td
                      className={`num${m.daysSinceLast >= STALE_MUSCLE_DAYS ? " analytics-stale" : ""}`}
                    >
                      {m.daysSinceLast}d
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {anyLocked ? (
            <p className="muted small analytics-table-footnote">
              - stimulating needs RIR or RPE logged for that muscle.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

export function PerExerciseSection({ perExercise }) {
  const [view, setView] = useState("chart");
  const [showSingles, setShowSingles] = useState(false);
  const { mainRows, singleRows, collapseSingles } = useMemo(
    () => partitionStrengthTableRows(perExercise),
    [perExercise]
  );
  const pick = useSyncExternalStore(subscribeArenaPick, readArenaPick);
  const hero = pickedLift(perExercise, pick.lift);
  /* The picked row stays pressed even without a weight to show up top; with no
     pick (or one that left the range) it is the lift shown above. */
  const pickedId = perExercise.some((ex) => ex.exerciseId === pick.lift)
    ? pick.lift
    : (hero?.exerciseId ?? null);

  return (
    <div className="stack lift-trends">
      {hero ? <PickedLift ex={hero} /> : null}
      <section className="card analytics-table-card">
        <ChartCardHead
          title="Strength trends"
          cardName="Strength trends"
          sub={
            <>
              Matched-effort <HowCalculatedButton title="Matched effort" copy={HOW_MATCHED_EFFORT} />{" "}
              trend per exercise where unlocked, with each session's top set, the weight you
              actually lifted, as the evidence.
            </>
          }
          view={view}
          onViewChange={setView}
        />
        {view === "chart" ? (
          <div className="analytics-chart-body">
            <StrengthTrendChart
              perExercise={mainRows}
              betweenRows={
                collapseSingles ? (
                  <StrengthSinglesCollapse
                    count={singleRows.length}
                    showSingles={showSingles}
                    onToggle={() => setShowSingles((open) => !open)}
                  />
                ) : null
              }
              afterPerExercise={collapseSingles && showSingles ? singleRows : null}
              pickedId={pickedId}
              onPick={(lift) => setArenaPick({ lift })}
            />
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Exercise</th>
                  <th scope="col">Top set</th>
                  <th scope="col">Top set change</th>
                  <th scope="col">
                    <span>Same effort</span>{" "}
                    <HowCalculatedButton title="Matched effort" copy={HOW_MATCHED_EFFORT} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {mainRows.map((ex) => (
                  <StrengthExerciseTableRow key={ex.exerciseId} ex={ex} />
                ))}
                {collapseSingles ? (
                  <>
                    <StrengthSinglesCollapse
                      count={singleRows.length}
                      showSingles={showSingles}
                      onToggle={() => setShowSingles((open) => !open)}
                      asTableRow
                    />
                    {showSingles
                      ? singleRows.map((ex) => (
                          <StrengthExerciseTableRow key={ex.exerciseId} ex={ex} />
                        ))
                      : null}
                  </>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
        <p className="small analytics-card-footlink">
          <Link to="?view=exercises">Estimated 1RM has its own view</Link>
        </p>
      </section>
    </div>
  );
}

export function BalanceSection({ balance }) {
  return (
    <section className="card stack">
      <div className="analytics-card-head stack">
        <h2 className="analytics-section-title">
          Balance <HowCalculatedButton title="Balance" copy={HOW_BALANCE} />
        </h2>
        <p className="muted small analytics-card-sub">
          Push vs. pull and quad vs. hamstring volume ratios from effective sets.
        </p>
      </div>
      <BalanceScale
        label="Push : Pull"
        value={balance.pushPull}
        leftCaption="pull-heavy"
        rightCaption="push-heavy"
      />
      <BalanceScale
        label="Quad : Hamstring"
        value={balance.quadHam}
        leftCaption="ham-heavy"
        rightCaption="quad-heavy"
      />
      {/* Always null in v1 - the row stays visible because the gap is part of
          the honesty contract (the reason ships in honestyNotes below). */}
      <BalanceScale label="Front : Rear delt" value={balance.frontRearDelt} unavailable />
    </section>
  );
}

function formatAdherence(value) {
  if (value === null) return <span className="muted small">not enough data</span>;
  return `${Math.round(value * 100)}%`;
}

function EffortDriftCell({ value }) {
  if (value === null) {
    return <span className="analytics-unlock">plan + log RIR or RPE to unlock</span>;
  }
  if (value === 0) return <span className="exec-drift--on-target">on target</span>;
  const sign = value > 0 ? "+" : "-";
  return (
    <span className="exec-drift--off">
      {sign}
      {formatEffort({ rir: Math.abs(value), effortUnit: "rir" })}{" "}
      <span className="muted small">{value > 0 ? "sandbagging" : "overreaching"}</span>
    </span>
  );
}

function EffortDriftCompact({ value }) {
  if (value === null) {
    return <span className="analytics-unlock muted small">plan + log RIR or RPE to unlock</span>;
  }
  const n = Math.abs(Math.round(value));
  /* Sub-rep drifts round to 0 - "stopped ~0 reps early" is nonsense, so they
     read as on target with the exact drift kept as the annotation. */
  if (n === 0) {
    const exact = Math.round(Math.abs(value) * 10) / 10;
    return (
      <span className="exec-drift--on-target muted small">
        on target
        {exact > 0
          ? ` (${value > 0 ? "+" : "-"}${formatEffort({ rir: exact, effortUnit: "rir" })})`
          : ""}
      </span>
    );
  }
  const repWord = n === 1 ? "rep" : "reps";
  const plain =
    value > 0 ? `stopped ~${n} ${repWord} early` : `pushed ~${n} ${repWord} past plan`;
  return (
    <span className="exec-drift--off muted small">
      {plain}{" "}
      <span className="exec-drift-flavor">{value > 0 ? "sandbagging" : "overreaching"}</span>
    </span>
  );
}

/* Meters cap the fill at 120%; the printed % is always the true value. */
const ADHERENCE_METER_MAX = 1.2;

function AdherenceMetric({ label, value, compact = false, delay = 0 }) {
  return (
    <div className={`exec-metric${compact ? " exec-metric--compact" : ""}`}>
      <span className="muted small">{label}</span>
      {value === null ? (
        <>
          <span />
          <span className="exec-val muted small">not enough data</span>
        </>
      ) : (
        <>
          <Meter value={value} max={ADHERENCE_METER_MAX} target={1} />
          <span className="exec-val">
            <CountUp text={`${Math.round(value * 100)}%`} delay={delay} />
          </span>
        </>
      )}
    </div>
  );
}

/** `leftOut`: block workouts the Regular view skips; `onCountAll` opens the view that has them. */
export function ExecutionSection({ execution, leftOut = 0, onCountAll }) {
  const [view, setView] = useState("chart");
  return (
    <section className="card analytics-table-card">
      <ChartCardHead
        title={
          <>
            Execution <HowCalculatedButton title="Execution" copy={HOW_EXECUTION} />
          </>
        }
        cardName="Execution"
        sub="Planned vs. logged for sets from a saved workout or a block. The headline line shows the concrete comparison; percentages and drift are the supporting detail."
        view={view}
        onViewChange={setView}
      />
      {execution.length === 0 ? (
        <div className="analytics-chart-body">
          <div className="analytics-empty-state">
            <div className="analytics-empty-state__ghost">
              <ExecutionEmptyGhost />
            </div>
            <div className="analytics-empty-state__body">
              {leftOut > 0 ? (
                <>
                  <p className="analytics-empty-state__title">Your block isn&apos;t counted here</p>
                  <p className="muted small analytics-empty-state__copy">
                    Regular leaves out {leftOut} block {leftOut === 1 ? "workout" : "workouts"}, and nothing else in this
                    range had a plan.
                  </p>
                  <button type="button" className="btn btn-secondary btn--compact" onClick={onCountAll}>
                    Count everything
                  </button>
                </>
              ) : (
                <>
                  <p className="analytics-empty-state__title">Nothing to compare yet</p>
                  <p className="muted small analytics-empty-state__copy">
                    Execution compares what a workout planned with what you logged. It fills in once
                    you log a workout from a saved template with planned sets.
                  </p>
                  <Link className="btn btn-secondary btn--compact" to="/templates">
                    Browse saved workouts
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : view === "chart" ? (
        <div className="analytics-chart-body">
          <div className="exec-rows">
            {execution.map((ex, i) => (
              <div key={ex.exerciseId} className="exec-row" style={{ "--row": i }}>
                <div className="exec-row-head stack">
                  <span className="exec-name">{ex.name}</span>
                  <span className="exec-verdict muted small">
                    {buildExecutionVerdict({
                      loadAdherence: ex.loadAdherence,
                      volumeAdherence: ex.volumeAdherence,
                      effortDrift: ex.effortDrift,
                    })}
                  </span>
                </div>
                <p className="exec-plan-actual">
                  {formatPlanActual(ex.planned, ex.actual, loadWeightUnit())}
                </p>
                <div className="exec-metrics-secondary">
                  <AdherenceMetric
                    label="Load"
                    value={ex.loadAdherence}
                    compact
                    delay={MX_DATA_LEAD_MS + Math.min(i, 8) * MX_STAGGER_MS}
                  />
                  <AdherenceMetric
                    label="Volume"
                    value={ex.volumeAdherence}
                    compact
                    delay={MX_DATA_LEAD_MS + Math.min(i, 8) * MX_STAGGER_MS}
                  />
                  <div className="exec-metric exec-metric--compact">
                    <span className="muted small">Effort</span>
                    <span />
                    <span className="exec-val">
                      <EffortDriftCompact value={ex.effortDrift} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Exercise</th>
                <th scope="col">Planned</th>
                <th scope="col">Did</th>
                <th scope="col">Load</th>
                <th scope="col">Volume</th>
                <th scope="col">Effort drift</th>
              </tr>
            </thead>
            <tbody>
              {execution.map((ex) => (
                <tr key={ex.exerciseId}>
                  <td>{ex.name}</td>
                  <td className="exec-table-side">
                    {formatPlannedSummary(ex.planned, loadWeightUnit())}
                  </td>
                  <td className="exec-table-side">
                    {formatActualSummary(ex.actual, loadWeightUnit())}
                  </td>
                  <td>{formatAdherence(ex.loadAdherence)}</td>
                  <td>{formatAdherence(ex.volumeAdherence)}</td>
                  <td>
                    <EffortDriftCell value={ex.effortDrift} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function DataQualitySection({ meta }) {
  return (
    <section className="card stack">
      <h2 className="analytics-section-title">Data quality</h2>
      {meta.effortCoverage === null ? (
        <p className="muted analytics-card-sub">no attributed sets in range</p>
      ) : (
        <>
          <div className="coverage-row">
            <p className="analytics-card-sub">
              Effort (RIR or RPE) logged on {Math.round(meta.effortCoverage * 100)}% of sets{" "}
              <HowCalculatedButton title="Effort logging" copy={HOW_EFFORT_MATTERS} />
            </p>
            <div className="coverage-meter">
              <Meter value={meta.effortCoverage} />
              <span className="coverage-meter__value">
                <CountUp text={`${Math.round(meta.effortCoverage * 100)}%`} delay={MX_DATA_LEAD_MS} />
              </span>
            </div>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            {EFFORT_RATIONALE_SHORT}
          </p>
        </>
      )}
      {Array.isArray(meta.honestyNotes) && meta.honestyNotes.length > 0 ? (
        <ul className="muted small analytics-honesty-notes">
          {meta.honestyNotes.map((note) => {
            const text = formatHonestyNote(note);
            return <li key={note}>{text}</li>;
          })}
        </ul>
      ) : null}
    </section>
  );
}

export function AnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const blockParam = searchParams.get("block");
  const linkedBlock =
    blockParam != null && blockParam !== "" && Number.isFinite(Number(blockParam))
      ? Number(blockParam)
      : null;
  /* Regular / Blocks / Everything. Only a tap is remembered: a block link or
     the opening guess for a first visit never becomes the saved choice. */
  const [blockRuns, setBlockRuns] = useState(() => peekRuns() ?? []);
  const [runsReady, setRunsReady] = useState(() => peekRuns() != null);
  const [savedScope, setSavedScope] = useState(() => loadAnalyticsScope());
  const [firstScope, setFirstScope] = useState(() => peekAutoScope());
  /* ?scope= shows a view without saving it as the choice (What's New tour). */
  const scopeParam = searchParams.get("scope");
  const askedScope = ["regular", "blocks", "all"].includes(scopeParam) ? scopeParam : null;
  const scopeView = scopeInView({
    linkedBlock,
    saved: askedScope ?? savedScope,
    auto: firstScope,
    runsReady,
    runCount: blockRuns.length,
  });
  const inBlockScope = scopeView === "blocks";
  const blockId = inBlockScope ? (linkedBlock ?? blockRuns[0]?.id ?? null) : null;
  /* What the regular cards are loaded with; "regular" while still deciding. */
  const scope = scopeView === "all" ? "all" : "regular";
  const storedLayout = useLayout();
  /* Block scope ignores Customize layout (bl4 / bl5 contract). */
  const analyticsLayout = storedLayout.analytics;
  const edit = useLayoutEdit();
  const editing = edit.editing && !inBlockScope;

  const [weeks, setWeeks] = useState(() => loadAnalyticsWeeks());
  const [summary, setSummary] = useState(() => peekAnalytics(loadAnalyticsWeeks(), scope));
  /* The range and view the DISPLAYED summary belongs to. The content re-keys
     on them, so a change keeps the old numbers on screen, dimmed (critic
     KEEP), until the new ones land - then the full entrance plays on the new
     data. */
  const [summaryWeeks, setSummaryWeeks] = useState(() => loadAnalyticsWeeks());
  const [summaryScope, setSummaryScope] = useState(scope);
  const summaryKey = `${summaryScope}:${summaryWeeks}`;
  const [exerciseIndex, setExerciseIndex] = useState(null);
  const [indexReady, setIndexReady] = useState(false);
  const [loading, setLoading] = useState(() => peekAnalytics(loadAnalyticsWeeks(), scope) == null);
  const [error, setError] = useState(null);
  const [blockSummary, setBlockSummary] = useState(null);
  const [blockLoading, setBlockLoading] = useState(false);
  const [openLift, setOpenLift] = useState(null);
  const undecided = scopeView == null;
  if (undecided && runsReady && summary && summaryScope === "regular") {
    setFirstScope(
      autoScope({
        runCount: blockRuns.length,
        regularWorkouts: summary.workoutCount ?? 0,
        blockWorkouts: summary.meta?.blockWorkouts ?? 0,
      })
    );
  }
  useEffect(() => {
    if (firstScope) putAutoScope(firstScope);
  }, [firstScope]);
  const [seenWeeks, setSeenWeeks] = useState(weeks);
  const [epoch, setEpoch] = useState(0);
  if (weeks !== seenWeeks) {
    setSeenWeeks(weeks);
    setEpoch((n) => n + 1);
  }
  const [visitQuiet] = useState(() => hasPlayedEntrance());
  const quiet = visitQuiet && epoch === 0;
  setAnalyticsQuiet(quiet);
  const view = parseAnalyticsView(searchParams);
  /* The view last edited does not replay its entrance after Done. */
  const [stillView, setStillView] = useState(null);
  if (editing ? stillView !== view : stillView !== null && stillView !== view) {
    setStillView(editing ? view : null);
  }
  /* Shared-axis direction for the view switch: the incoming view slides in
     from the side of the tab the user moved toward. Remembered across the
     render so the Cascade below can read where we came from. */
  const prevViewRef = useRef(view);
  const axis = axisBetween(ANALYTICS_VIEW_KEYS, prevViewRef.current, view);
  useEffect(() => {
    prevViewRef.current = view;
  }, [view]);

  /* A tab tapped while the tabs are stuck opens its view at the top, not as
     far down as the last one was read. */
  const fromPinnedRef = useRef(false);
  const viewRef = useRef(null);
  useLayoutEffect(() => {
    if (fromPinnedRef.current && viewRef.current) startUnderTabs(viewRef.current);
    fromPinnedRef.current = false;
  }, [view]);

  function selectWeeks(nextWeeks) {
    setWeeks(nextWeeks);
    saveAnalyticsWeeks(nextWeeks);
  }

  function setBlockParam(nextId) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("scope");
        if (nextId == null) next.delete("block");
        else next.set("block", String(nextId));
        return next;
      },
      { replace: true }
    );
  }

  /* Lifts is the first page of a block; ?show=days is the board. */
  function setBlockTab(next) {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "days") params.set("show", "days");
        else params.delete("show");
        return params;
      },
      { replace: true }
    );
  }

  function selectScope(next) {
    if (next === scopeView) return;
    edit.leave();
    setOpenLift(null);
    setSavedScope(next);
    saveAnalyticsScope(next);
    if (linkedBlock != null || askedScope) setBlockParam(null);
  }

  function selectRun(id) {
    setOpenLift(null);
    setBlockParam(id);
  }

  function setView(nextView) {
    if (!ANALYTICS_VIEW_KEYS.includes(nextView)) return;
    fromPinnedRef.current = nextView !== view && tabsPinned();
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("view", nextView);
        return next;
      },
      { replace: true }
    );
  }

  function setExerciseParam(nextExercise) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("view", "exercises");
        if (nextExercise) next.set("exercise", nextExercise);
        else next.delete("exercise");
        return next;
      },
      { replace: true }
    );
  }

  useEffect(() => {
    let cancelled = false;

    async function loadIndex() {
      try {
        const data = await analyticsApi.getExerciseIndex();
        if (!cancelled) setExerciseIndex(data);
      } catch {
        if (!cancelled) setExerciseIndex(null);
      } finally {
        if (!cancelled) setIndexReady(true);
      }
    }

    loadIndex();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRuns() {
      try {
        const data = await analyticsApi.getBlockRuns();
        if (cancelled) return;
        const runs = sortRuns(data?.runs);
        putRuns(runs);
        setBlockRuns(runs);
      } catch {
        /* Keep what is on screen; the switch simply stays as it was. */
      } finally {
        if (!cancelled) setRunsReady(true);
      }
    }

    loadRuns();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (inBlockScope) return;
      const hit = peekAnalytics(weeks, scope);
      if (hit) {
        setSummary(hit);
        setSummaryWeeks(weeks);
        setSummaryScope(scope);
        setLoading(false);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const { from, to } = rangeForWeeks(weeks);
        const data = await analyticsApi.getSummary({ from, to, scope });
        if (!cancelled) {
          putAnalytics(weeks, scope, data);
          setSummary(data);
          setSummaryWeeks(weeks);
          setSummaryScope(scope);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [weeks, scope, inBlockScope]);

  useEffect(() => {
    let cancelled = false;

    async function loadBlock() {
      if (!inBlockScope) {
        setBlockSummary(null);
        setBlockLoading(false);
        return;
      }
      if (blockId == null) return; // the runs are still loading
      setBlockLoading(true);
      setError(null);
      try {
        const data = await analyticsApi.getBlockRunSummary(blockId);
        if (!cancelled) {
          setBlockSummary(data);
          setBlockLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        /* Missing / other-user / bad id: back to the view without the link,
           no toast. A block gone from the list as well reads as Regular. */
        if (err && (err.status === 404 || err.status === 400)) {
          setBlockSummary(null);
          setBlockLoading(false);
          setBlockRuns((prev) => prev.filter((r) => String(r.id) !== String(blockId)));
          setBlockParam(null);
          return;
        }
        setError(err);
        setBlockLoading(false);
      }
    }

    loadBlock();
    return () => {
      cancelled = true;
    };
    // blockSummary intentionally omitted: keep previous dimmed while refreshing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blockId, inBlockScope]);

  useEffect(() => {
    if (summary || blockSummary) markEntrancePlayed();
  }, [summary, blockSummary]);

  /* A chart plays its entrance when it comes on screen, not when the page
     loads (Seth, Nov 16: under the Arena the charts start below the fold, so
     the bars had finished charging before anyone saw them). Each card of the
     open view holds its data draw (analytics-motion.css, [data-hold]) until
     its top is a quarter of the way up the screen. */
  const pageRef = useRef(null);
  const hasSummary = Boolean(inBlockScope ? blockSummary : summary);
  const holdKey = inBlockScope
    ? `block:${blockId}:${blockSummary?.asOf ?? ""}`
    : `${view}:${summaryKey}`;
  useEffect(() => {
    const page = pageRef.current;
    if (!page || !hasSummary || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-seen", "");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -25% 0px" }
    );
    for (const card of page.querySelectorAll(".analytics-view .hb-content > *, .analytics-view > .card")) {
      if (card.hasAttribute("data-seen")) continue;
      card.setAttribute("data-hold", "");
      io.observe(card);
    }
    return () => io.disconnect();
  }, [hasSummary, holdKey]);

  useEffect(() => {
    if (inBlockScope) {
      publishArenaFacts({ analytics: { weeks: null, summary: null, block: blockSummary, lift: openLift } });
      return;
    }
    publishArenaFacts({ analytics: { weeks: summaryWeeks, summary } });
  }, [summary, summaryWeeks, inBlockScope, blockSummary, openLift]);

  const isEmpty =
    summary &&
    (summary.perMuscle?.length ?? 0) === 0 &&
    (summary.perExercise?.length ?? 0) === 0;

  const indexExerciseCount = exerciseIndex?.exercises?.length ?? 0;
  const isNewUser = indexReady && exerciseIndex != null && indexExerciseCount === 0;

  /* The page itself is arranged with these (EditBoard). The range, the block
     chips and the view tabs are not cards: they always stay. So does each
     view's main card (`locked` in screenLayout), which keeps its tab. */
  const viewRows = analyticsLayout.views[view];

  function setViewRows(rows) {
    let next = { ...analyticsLayout, views: { ...analyticsLayout.views, [view]: rows } };
    const quality = rows.find((r) => r.id === "quality");
    if (quality) next = setAnalyticsSectionOn(next, view, "quality", quality.on);
    setAnalyticsLayout(next);
  }

  function renderTop(id) {
    if (id === "tiles") return <StatTiles summary={summary} />;
    return null;
  }

  function renderCard(id) {
    switch (id) {
      case "volume":
        return (
          <PerMuscleSection
            perMuscle={summary.perMuscle}
            granularity={summary.meta?.seriesGranularity}
            effortCoverage={summary.meta?.effortCoverage}
          />
        );
      case "balance":
        return <BalanceSection balance={summary.balance} />;
      case "trends":
        return <PerExerciseSection perExercise={summary.perExercise} />;
      case "explorer":
        return (
          <ExercisesView
            weeks={weeks}
            scope={summaryScope}
            range={rangeForWeeks(weeks)}
            perExercise={summary?.perExercise ?? []}
            exerciseParam={searchParams.get("exercise")}
            onExerciseParamChange={setExerciseParam}
          />
        );
      case "execution":
        return (
          <ExecutionSection
            execution={summary.execution ?? []}
            leftOut={summaryScope === "regular" ? blockWorkouts : 0}
            onCountAll={() => selectScope("all")}
          />
        );
      case "quality":
        return <DataQualitySection meta={summary.meta} />;
      default:
        return null;
    }
  }

  const blockWorkouts = summary?.meta?.blockWorkouts ?? 0;
  const showSwitch = !undecided && (blockRuns.length > 0 || blockWorkouts > 0);
  /* Regular with nothing in it, next to a block that has something. */
  const onlyBlocks = isEmpty && summaryScope === "regular" && blockWorkouts > 0;
  const showSkeleton =
    !error && (undecided || (inBlockScope ? !blockSummary : loading && !summary));

  /* Under the open arena (components/glance): what stands on the platform. */
  let glance = null;
  if (!error && !editing) {
    if (inBlockScope) glance = blockSummary ? <BlockGlance summary={blockSummary} /> : null;
    else if (summary && !isEmpty && !undecided && hasGlance(summary)) {
      glance = <AnalyticsGlance summary={summary} view={view} scope={summaryScope} weeks={summaryWeeks} />;
    }
  }

  return (
    <GlancePage
      pageRef={pageRef}
      className={`stack analytics-page${quiet ? " mx-quiet" : ""}`}
      glance={glance}
      loading={showSkeleton && !edit.editing}
      elsewhere={view !== "strength" || searchParams.get("show") === "days" || searchParams.has("exercise")}
      label="Analytics at a glance"
    >
      <div>
        <h1 className="page-title">Analytics</h1>
        <p className="muted analytics-intro">
          {inBlockScope
            ? "One block against its plan, week by week, and where it is heading."
            : "Volume, strength trends, and balance from your logged sets."}
        </p>
      </div>

      {showSwitch ? (
        <ScopeSwitch value={scopeView} hasBlocks={blockRuns.length > 0} onChange={selectScope} />
      ) : null}
      {!inBlockScope ? <RangeChips weeks={weeks} onSelect={selectWeeks} /> : null}
      {!inBlockScope && !undecided && summary && !onlyBlocks ? (
        <ScopeNote scope={summaryScope} blockWorkouts={blockWorkouts} onChange={selectScope} />
      ) : null}

      <ErrorMessage error={error} />
      {/* Skeleton only on first load, shown AT ONCE (no reveal delay) so the
          body never loads as a blank scene; it reserves the final layout.
          A range refetch dims the previous render in place instead. */}
      {showSkeleton ? (
        <LoadingState
          tone="skeleton"
          variant="analytics"
          delayed={false}
          slowLabel="Taking longer than usual…"
        />
      ) : null}

      {inBlockScope && blockSummary ? (
        <BlockScopeView
          key={blockSummary.run?.id ?? blockId}
          summary={blockSummary}
          runs={blockRuns}
          loading={blockLoading}
          onSelectRun={selectRun}
          onOpenLift={setOpenLift}
          onRegular={() => selectScope("regular")}
          tab={searchParams.get("show") === "days" ? "days" : "lifts"}
          onTab={setBlockTab}
        />
      ) : null}

      {!inBlockScope && !undecided && !error && summary ? (
        isEmpty && view !== "exercises" ? (
          <Cascade key={summaryKey} className={`stack analytics-content mx-fade-in${loading ? " is-refreshing" : ""}`}>
            <LayoutViewTabs value={view} onChange={setView} />
            <Cascade key={view} axis={axis} className="card stack analytics-page-empty analytics-empty-surface">
              {onlyBlocks ? (
                <>
                  <p className="analytics-unlock" style={{ margin: 0 }}>
                    Every workout in the last {weeks} weeks was from a block.
                  </p>
                  <div className="ba-empty-actions">
                    {blockRuns.length > 0 ? (
                      <button type="button" className="btn" onClick={() => selectScope("blocks")}>
                        Open your block
                      </button>
                    ) : null}
                    <button type="button" className="btn btn-secondary" onClick={() => selectScope("all")}>
                      Count everything
                    </button>
                  </div>
                </>
              ) : !indexReady ? (
                <p className="muted small" style={{ margin: 0 }}>
                  Checking your history…
                </p>
              ) : view === "strength" ? (
                <>
                  <StrengthEmptyGhost />
                  <p className="analytics-unlock" style={{ margin: 0 }}>
                    Two sessions of the same lift unlock its trend.
                  </p>
                  {isNewUser ? (
                    <p className="small" style={{ margin: 0 }}>
                      <Link to="/log-workout">Log your first workout</Link>
                    </p>
                  ) : (
                    <p className="muted" style={{ margin: 0 }}>
                      No sets in the last {weeks} weeks - try a longer range with the chips above.
                    </p>
                  )}
                </>
              ) : view === "execution" ? (
                <>
                  <ExecutionEmptyGhost />
                  <p className="muted small analytics-chart-note" style={{ margin: 0 }}>
                    Log workouts from a template with planned sets to unlock execution fidelity.
                  </p>
                  {isNewUser ? (
                    <p className="small" style={{ margin: 0 }}>
                      <Link to="/log-workout">Log your first workout</Link>
                    </p>
                  ) : null}
                </>
              ) : (
                <>
                  <MusclesEmptyGhost />
                  <p className="analytics-unlock" style={{ margin: 0 }}>
                    Log 3 workouts and this becomes your volume trend.
                  </p>
                  {isNewUser ? (
                    <>
                      <p className="muted" style={{ margin: 0 }}>
                        You haven&apos;t logged any sets yet. Once you record a workout, volume and
                        strength trends will show up here.
                      </p>
                      <p className="small" style={{ margin: 0 }}>
                        <Link to="/log-workout">Log your first workout</Link>
                      </p>
                    </>
                  ) : (
                    <p className="muted" style={{ margin: 0 }}>
                      No sets in the last {weeks} weeks - try a longer range with the chips above.
                    </p>
                  )}
                </>
              )}
            </Cascade>
          </Cascade>
        ) : (
          <Cascade key={summaryKey} className={`stack analytics-content mx-fade-in${loading ? " is-refreshing" : ""}`}>
            <EditBoard
              edit={edit}
              rows={analyticsLayout.top}
              sections={ANALYTICS_TOP_SECTIONS}
              onRows={(top) => setAnalyticsLayout({ ...analyticsLayout, top })}
              renderSection={renderTop}
              tall
            />
            <LayoutViewTabs value={view} onChange={setView} />
            {/* Re-keyed per view: the incoming view slides in along the tab
                order (shared axis) and its cards cascade, then each chart
                runs its own data draw. */}
            <div key={view} ref={viewRef} className="analytics-view">
              <EditBoard
                edit={edit}
                rows={viewRows}
                sections={ANALYTICS_VIEW_SECTIONS[view]}
                onRows={setViewRows}
                renderSection={renderCard}
                locked={LOCKED_CARDS}
                notes={SHARED_NOTES}
                tall
                className={
                  editing || stillView === view ? "" : `mx-cascade${axis ? ` mx-axis-${axis}` : ""}`
                }
              />
            </div>
            {editing ? null : (
              <EditButton
                rows={[...analyticsLayout.top, ...viewRows]}
                accent={null}
                onClick={edit.enter}
              >
                Edit Analytics
              </EditButton>
            )}
            <EditDock
              edit={{
                ...edit,
                leave() {
                  edit.leave();
                  keepPageUp();
                },
              }}
              label="Edit Analytics"
              onReset={() => {
                edit.flipAll();
                edit.record(() => resetLayoutScreen("analytics"));
                edit.say("Analytics reset");
              }}
            />
          </Cascade>
        )
      ) : null}
    </GlancePage>
  );
}
