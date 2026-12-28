import { useState } from "react";
import { BalanceScale } from "./BalanceScale.jsx";
import { ChartTableToggle } from "./ChartTableToggle.jsx";
import { ExecutionEmptyGhost } from "./EmptyStateGhosts.jsx";
import { HowCalculatedButton } from "./HowCalculatedButton.jsx";
import { Meter } from "./Meter.jsx";
import { MuscleVolumeHeatmap } from "./MuscleVolumeHeatmap.jsx";
import { CountUp } from "../motion/CountUp.jsx";
import { formatEffort } from "../../lib/effortDisplay.js";
import { buildExecutionVerdict, formatActualSummary, formatPlanActual, formatPlannedSummary } from "../../lib/executionVerdict.js";
import { formatHonestyNote } from "../../lib/honestyNoteCopy.js";
import { MX_DATA_LEAD_MS, MX_STAGGER_MS } from "../../lib/useCountUp.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";

/** The cards that open out of Analytics > Muscles and Workouts > Saved. */

/** A muscle untrained this many days gets the warn tint in the volume
    table - two missed weekly slots, deliberately lenient enough not to
    punish a 10-day rotation. */
const STALE_MUSCLE_DAYS = 14;

export const HOW_EFFECTIVE_SETS =
  "Each set counts toward a muscle by its fractional attribution from the exercise catalog (a bench set is mostly chest, partly triceps and shoulders). Counted for every set, with or without RIR (RPE counts too: RIR = 10 − RPE).";
export const HOW_STIMULATING_SETS =
  "Attribution fraction × a stimulus multiplier from the set's RIR (RPE counts too: RIR = 10 - RPE). Sets closer to failure count for more. Sets logged without RIR or RPE are excluded from this number.";
const HOW_EXECUTION =
  "Each row shows what you planned vs. what you logged (sets, reps, weight, RIR). Load % = actual weight ÷ planned; Volume % = sets done ÷ sets planned; effort drift = actual RIR − planned (positive = stopped earlier). Only workouts started from a saved one count here; a block has its own page.";
const HOW_BALANCE =
  "Push vs. pull and quad vs. hamstring ratios use effective sets summed over the engine's muscle groups (push: chest, shoulders, triceps; pull: lats, middle back, traps, biceps; quads and hamstrings each stand alone). The shaded band is a rough 0.8–1.25 guide, not a prescription.";
const HOW_EFFORT_MATTERS =
  "Two sets of 10 can be worlds apart - one taken to the limit, one with five reps left. RIR (or RPE) is how LogChamp tells them apart, so hard sets count for more than easy ones. Sets logged without it still count toward volume, but cannot feed stimulating sets, matched-effort trends, or execution.";
const EFFORT_RATIONALE_SHORT =
  "Two sets of 10 can be worlds apart - one at the limit, one with five reps left. Effort is how LogChamp tells them apart.";

const VOLUME_VIEW_OPTIONS = [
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

/** Every muscle, week by week, as a heatmap or a table. */
export function MuscleWeeksSection({ perMuscle, granularity, effortCoverage }) {
  const [view, setView] = useState("trend");
  const anyLocked = perMuscle.some((m) => m.stimulatingSets === null);
  return (
    <section className="card analytics-table-card">
      <ChartCardHead
        title="Weekly volume by muscle"
        cardName="Weekly volume by muscle"
        sub={
          <>
            Sets a week, and how many of them were hard.{" "}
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
      {view === "trend" ? (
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

export function ExecutionSection({ execution }) {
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
        sub="What your saved workouts planned against what you logged, over the last 8 weeks."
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
              <p className="analytics-empty-state__title">Nothing to compare yet</p>
              <p className="muted small analytics-empty-state__copy">
                Execution compares what a workout planned with what you logged. It fills in once
                you log a saved workout that has planned sets.
              </p>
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
