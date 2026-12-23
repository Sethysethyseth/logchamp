import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as analyticsApi from "../../api/analyticsApi.js";
import { ErrorMessage } from "../ErrorMessage.jsx";
import { LoadingState } from "../LoadingState.jsx";
import { HowCalculatedButton } from "./HowCalculatedButton.jsx";
import { ChartTableToggle } from "./ChartTableToggle.jsx";
import { niceScale } from "../../lib/chartScale.js";
import { formatEffort } from "../../lib/effortDisplay.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { formatEstimate, formatWeight, roundToPlate } from "../../lib/weightDisplay.js";
import { useReducedMotion } from "../../lib/useReducedMotion.js";
import { setArenaPick } from "../../lib/arenaPick.js";
import { targetLines } from "../../lib/arenaPlatform.js";
import { useGear } from "../../lib/customGear.js";
import { createShow, showRows } from "../arena/gearShow.js";
import { liftGain } from "../../lib/liftGain.js";
import { ExercisesEmptyGhost } from "./EmptyStateGhosts.jsx";
import { GearIcon } from "./GearIcon.jsx";
import { LineHistoryChart } from "./LineHistoryChart.jsx";
import { GainNumber, SparklinePlot } from "./StrengthTrendChart.jsx";

/** Bottom edge of the sticky top chrome the Analytics page sits under
    (desktop `.nav`; phone bottom-nav hides it so this returns 0). */
function stickyHeaderBottom() {
  if (typeof document === "undefined") return 0;
  const nav = document.querySelector(".nav");
  if (!nav) return 0;
  const style = window.getComputedStyle(nav);
  if (style.display === "none" || style.visibility === "hidden") return 0;
  if (style.position !== "sticky" && style.position !== "fixed") return 0;
  const rect = nav.getBoundingClientRect();
  if (rect.height <= 0 || rect.bottom <= 0) return 0;
  return rect.bottom;
}

function panelDomId(identityKey) {
  return `ex-detail-${String(identityKey).replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

/** Trailing window for the Active roster lens (most recent session). */
const ACTIVE_WINDOW_WEEKS = 8;
const ACTIVE_WINDOW_DAYS = ACTIVE_WINDOW_WEEKS * 7;

const ROSTER_LENS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "all", label: "All" },
];

const HOW_REP_TARGETS =
  "Working weights for common rep targets, inverted from your best estimated 1RM (Epley). Plate-rounded to what you can actually load. Targets outside your logged rep range are less reliable.";
const HOW_MATCHED_EFFORT =
  "Compares your estimated 1RM only across sets you took at the same RIR (RPE counts too: RIR = 10 − RPE), so progress shows up even when you never max out. Uses the RIR you log most often for this exercise; needs 2 or more sessions at the same RIR.";
const HOW_E1RM_HISTORY =
  "Each point is your best estimated 1RM for that session (Epley), using the heaviest comparable set you logged that day.";

/** URL param: catalog id as-is, user exercises as `user:<id>`. */
export function serializeExerciseParam(identity) {
  if (!identity) return null;
  if (identity.userExerciseId != null) return `user:${identity.userExerciseId}`;
  if (identity.exerciseId) return identity.exerciseId;
  return null;
}

export function parseExerciseParam(raw) {
  if (!raw || typeof raw !== "string") return null;
  if (raw.startsWith("user:")) {
    const id = Number(raw.slice("user:".length));
    return Number.isInteger(id) ? { userExerciseId: id } : null;
  }
  return { exerciseId: raw };
}

function identityKey(identity) {
  if (!identity) return null;
  if (identity.userExerciseId != null) return `user:${identity.userExerciseId}`;
  return identity.exerciseId ?? null;
}

function daysAgo(isoDate) {
  const ms = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
}

function formatShortDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function fmtSets(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function formatWeekLabel(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function weekTip(w) {
  const label = `Week of ${formatWeekLabel(w.weekStart)}`;
  if (w.effectiveSets <= 0) return `${label}: no sets`;
  const eff = `${fmtSets(w.effectiveSets)} effective set${w.effectiveSets === 1 ? "" : "s"}`;
  return w.stimulatingSets != null
    ? `${label}: ${eff} · ${fmtSets(w.stimulatingSets)} stimulating`
    : `${label}: ${eff}`;
}

/**
 * Mini weekly bar chart for one exercise. Bars are the honest mark for
 * discrete weekly set counts (a line would imply continuity across weeks);
 * zero-based `niceScale` keeps heights proportional, a baseline plus faint
 * empty-week stubs make rest weeks read as gaps rather than missing data,
 * and the peak label + first/last week dates carry the scale and time
 * context directly - matching the panel's other charts, which never gate a
 * value behind height alone.
 */
function WeeklyVolumeMini({ weeklyVolume, weeks }) {
  if (!Array.isArray(weeklyVolume) || weeklyVolume.length === 0) {
    return <p className="muted small">not enough data</p>;
  }

  const anyInRange = weeklyVolume.some(
    (w) => w.effectiveSets > 0 || (w.stimulatingSets ?? 0) > 0
  );
  if (!anyInRange) {
    return (
      <p className="muted small ex-detail-range-empty">
        No sets in the last {weeks} weeks. Try a longer range with the chips above.
      </p>
    );
  }

  const dataMax = Math.max(...weeklyVolume.map((w) => w.effectiveSets));
  const { max } = niceScale(dataMax);
  const first = weeklyVolume[0];
  const last = weeklyVolume[weeklyVolume.length - 1];

  return (
    <div
      className="ex-weekly-volume"
      role="img"
      aria-label={`Weekly effective sets over the last ${weeks} weeks, peak ${fmtSets(dataMax)}`}
    >
      <div className="ex-weekly-volume-plot">
        <span className="ex-weekly-volume-peak" aria-hidden="true">
          {fmtSets(dataMax)} sets
        </span>
        <div className="ex-weekly-volume-bars">
          {weeklyVolume.map((w) => {
            const empty = w.effectiveSets <= 0;
            const frac = max > 0 ? Math.min(w.effectiveSets / max, 1) : 0;
            return (
              <span
                key={w.weekStart}
                className={`ex-weekly-volume-bar${empty ? " ex-weekly-volume-bar--empty" : ""}`}
                style={empty ? undefined : { height: `max(${frac * 100}%, 6%)` }}
                title={weekTip(w)}
              />
            );
          })}
        </div>
      </div>
      <div className="ex-weekly-volume-axis" aria-hidden="true">
        <span>{formatWeekLabel(first.weekStart)}</span>
        <span>{formatWeekLabel(last.weekStart)}</span>
      </div>
    </div>
  );
}

function MatchedEffortBlock({ trend }) {
  if (!trend) {
    return <p className="analytics-unlock small">log RIR or RPE across 2+ sessions</p>;
  }
  const sign = trend.delta >= 0 ? "+" : "−";
  return (
    <p className="small ex-matched-effort">
      {sign}
      {formatEstimate(Math.abs(trend.delta))}{" "}
      <span className="muted">
        @ {formatEffort({ rir: trend.rir, effortUnit: trend.effortUnit })} · {trend.sessions}{" "}
        sessions
      </span>
    </p>
  );
}

const PR_TYPE_LABELS = {
  weightPR: "Weight",
  e1rmPR: "e1RM",
  repsAtWeightPR: "Reps",
};

function formatPRValue(pr) {
  if (!pr) return null;
  if (pr.type === "weightPR") {
    return `${formatWeight(pr.value)} × ${formatRepsValue(pr.reps)}`;
  }
  if (pr.type === "e1rmPR") {
    return `~${formatEstimate(pr.value)} (from ${formatWeight(pr.weight)} × ${formatRepsValue(pr.reps)})`;
  }
  if (pr.type === "repsAtWeightPR") {
    return `${formatWeight(pr.weight)} × ${formatRepsValue(pr.value)}`;
  }
  return String(pr.value);
}

function PersonalRecordsCard({ personalRecords }) {
  if (!personalRecords) {
    return (
      <section className="card stack ex-pr-slot">
        <h3 className="analytics-section-title">Personal records</h3>
        <p className="analytics-unlock small">log weighted sets with reps to track PRs</p>
      </section>
    );
  }

  const { weightPR, e1rmPR, repsAtWeightPR } = personalRecords;
  const hasPRs = weightPR || e1rmPR || repsAtWeightPR;

  if (!hasPRs) {
    return (
      <section className="card stack ex-pr-slot">
        <h3 className="analytics-section-title">Personal records</h3>
        <p className="analytics-unlock small">log weighted sets with reps to track PRs</p>
      </section>
    );
  }

  const prList = [
    weightPR ? { ...weightPR, type: "weightPR" } : null,
    e1rmPR ? { ...e1rmPR, type: "e1rmPR" } : null,
    repsAtWeightPR ? { ...repsAtWeightPR, type: "repsAtWeightPR" } : null,
  ].filter(Boolean);

  return (
    <section className="card stack ex-pr-slot">
      <h3 className="analytics-section-title">Personal records</h3>
      <ul className="ex-pr-list">
        {prList.map((pr) => (
          <li
            key={pr.type}
            className={`ex-pr-row${pr.type === "e1rmPR" ? " ex-pr-row--estimate" : ""}`}
          >
            <span className="ex-pr-type-badge">{PR_TYPE_LABELS[pr.type]}</span>
            <span className="ex-pr-value">{formatPRValue(pr)}</span>
            <span className="ex-pr-date muted small">{formatShortDate(pr.performedAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* The picked target on a small arena stage: its plates on the bar, its numbers on the board. */
function TargetStage({ name, reps, weight, unit }) {
  const canvasRef = useRef(null);
  const showRef = useRef(null);
  const kind = useGear(name);
  const load = { weight, lines: targetLines({ name, reps, weight }) };
  const loadRef = useRef(load);
  const shown = useRef("");
  const key = load.lines.join();
  useEffect(() => {
    loadRef.current = load;
    if (showRef.current && shown.current !== key) showRef.current.set(load);
    shown.current = key;
  });
  useEffect(() => {
    const show = createShow(canvasRef.current, { kind, unit: unit === "kg" ? "kg" : "lb", ...loadRef.current });
    showRef.current = show;
    return () => {
      showRef.current = null;
      show.destroy();
    };
  }, [kind, unit]);
  return (
    <canvas
      ref={canvasRef}
      className="ex-target-stage"
      style={{ aspectRatio: `100 / ${showRows(kind, true)}` }}
      role="img"
      aria-label={`${name} loaded to ${formatWeight(weight, unit)}`}
      data-no-tab-swipe=""
    />
  );
}

function RepTargetsCard({ name, repTargets }) {
  const unit = loadWeightUnit();
  const [reps, setReps] = useState(null);
  const hasExtrapolated = Array.isArray(repTargets) && repTargets.some((r) => r.extrapolated);
  /* The arena's platform goes back to the top set once the lift closes. */
  useEffect(() => () => setArenaPick({ target: null }), []);

  if (repTargets === null) {
    return (
      <section className="card stack ex-rep-targets-card">
        <div className="ex-detail-head stack">
          <h2 className="analytics-section-title">Working weight targets</h2>
          <p className="analytics-unlock">log weighted sets with reps to unlock rep targets</p>
        </div>
      </section>
    );
  }

  const maxWeight = Math.max(...repTargets.map((r) => r.weight));
  const picked = repTargets.find((r) => r.reps === reps) ?? repTargets[0];
  const load = (row) => {
    setReps(row.reps);
    setArenaPick({ target: { name, reps: row.reps, weight: roundToPlate(row.weight, unit) } });
  };

  return (
    <section className="card stack ex-rep-targets-card">
      <div className="ex-detail-head stack">
        <h2 className="analytics-section-title">
          Working weight targets{" "}
          <HowCalculatedButton title="Rep targets" copy={HOW_REP_TARGETS} />
        </h2>
        <p className="muted small analytics-card-sub">Estimated from your best set. Tap a rep max to load it.</p>
      </div>
      {picked ? (
        <TargetStage name={name} reps={picked.reps} weight={roundToPlate(picked.weight, unit)} unit={unit} />
      ) : null}
      <ul className="ex-rep-targets-ladder">
        {repTargets.map((row) => {
          const frac = maxWeight > 0 ? row.weight / maxWeight : 0;
          return (
            <li key={row.reps}>
              <button
                type="button"
                className={`ex-rep-target-row${row.extrapolated ? " ex-rep-target-row--extrapolated" : ""}`}
                aria-pressed={row === picked}
                aria-label={`${row.reps} rep max, ${formatWeight(roundToPlate(row.weight, unit), unit)}`}
                onClick={() => load(row)}
              >
                <span className="ex-rep-target-reps">{row.reps}RM</span>
                <span className="ex-rep-target-bar-wrap">
                  <span
                    className="ex-rep-target-bar"
                    style={{ width: `${frac * 100}%` }}
                  />
                </span>
                <span className="ex-rep-target-weight">
                  {formatWeight(roundToPlate(row.weight, unit), unit)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {hasExtrapolated ? (
        <p className="muted small ex-rep-targets-footnote">
          Muted rows are outside your logged rep range.
        </p>
      ) : null}
    </section>
  );
}

function ExerciseDetailPanel({ id, detail, weeks, loading, error, onClose }) {
  if (loading) {
    return (
      <section id={id} className="card ex-detail-panel ex-detail-panel--inline" aria-busy="true">
        <LoadingState tone="skeleton" variant="session" rows={2} slowLabel="Loading exercise detail…" />
      </section>
    );
  }

  if (error) {
    return (
      <section id={id} className="card ex-detail-panel ex-detail-panel--inline stack">
        <ErrorMessage error={error} />
        <button type="button" className="btn-secondary ex-detail-close" onClick={onClose}>
          Back to list
        </button>
      </section>
    );
  }

  if (!detail) return null;

  const { totals, topSets, matchedEffortTrend, e1rmHistory, weeklyVolume, repTargets } = detail;

  return (
    <section
      id={id}
      className="card stack ex-detail-panel ex-detail-panel--inline"
      aria-label={`${detail.name} detail`}
    >
      <div className="row ex-detail-title-row">
        <h2 className="ex-detail-title">{detail.name}</h2>
        <button type="button" className="btn-secondary ex-detail-close" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="ex-totals-row">
        <div className="ex-total">
          <span className="muted small">Sessions</span>
          <span className="ex-total-val">{totals.sessions}</span>
        </div>
        <div className="ex-total">
          <span className="muted small">Sets</span>
          <span className="ex-total-val">{totals.sets}</span>
        </div>
        <div className="ex-total">
          <span className="muted small">Effective</span>
          <span className="ex-total-val">
            {totals.effectiveSets > 0 ? totals.effectiveSets : (
              <span className="muted small">not enough data</span>
            )}
          </span>
        </div>
        <div className="ex-total">
          <span className="muted small">Stimulating</span>
          <span className="ex-total-val">
            {totals.stimulatingSets === null ? (
              <span className="analytics-unlock small">log RIR or RPE</span>
            ) : (
              totals.stimulatingSets
            )}
          </span>
        </div>
      </div>

      <section className="card stack ex-detail-support ex-history-card">
        <h3 className="analytics-section-title">
          e1RM history{" "}
          <HowCalculatedButton title="e1RM history" copy={HOW_E1RM_HISTORY} />
        </h3>
        <LineHistoryChart
          points={(e1rmHistory ?? []).map((p) => ({ at: p.date, value: p.e1rm }))}
          format={formatEstimate}
          label={`${detail.name} estimated 1RM by session`}
        />
      </section>

      <RepTargetsCard name={detail.name} repTargets={repTargets} />

      <PersonalRecordsCard personalRecords={detail.personalRecords} />

      <section className="card stack ex-detail-support ex-top-sets-card">
        <h3 className="analytics-section-title">Top sets</h3>
        {topSets.length === 0 ? (
          <p className="muted small">not enough data</p>
        ) : (
          <ul className="ex-top-sets-list">
            {topSets.map((ts, idx) => (
              <li
                key={`${ts.performedAt}-${ts.weight}-${ts.reps}`}
                className={`ex-top-set-row${idx === 0 ? " ex-top-set-row--headline" : ""}`}
              >
                <span className="ex-top-set-val">
                  {ts.reps != null
                    ? `${formatWeight(ts.weight)} × ${formatRepsValue(ts.reps)}`
                    : formatWeight(ts.weight)}
                </span>
                <span className="ex-top-set-date muted small">{formatShortDate(ts.performedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack ex-detail-support">
        <h3 className="analytics-section-title">Weekly volume</h3>
        <WeeklyVolumeMini weeklyVolume={weeklyVolume} weeks={weeks} />
      </section>

      <section className="card stack ex-detail-support">
        <h3 className="analytics-section-title">
          Matched effort{" "}
          <HowCalculatedButton title="Matched effort" copy={HOW_MATCHED_EFFORT} />
        </h3>
        <MatchedEffortBlock trend={matchedEffortTrend} />
      </section>
    </section>
  );
}

/** Range stats keyed by catalog id and by name, so a roster row (whole
    history) can show what happened inside the selected range. */
function indexRangeStats(perExercise) {
  const byId = new Map();
  const byName = new Map();
  for (const ex of Array.isArray(perExercise) ? perExercise : []) {
    if (ex.exerciseId) byId.set(ex.exerciseId, ex);
    if (ex.name) byName.set(ex.name.toLowerCase(), ex);
  }
  return { byId, byName };
}

function rangeStatsFor(row, stats) {
  const id = row.identity?.exerciseId;
  if (id && stats.byId.has(id)) return stats.byId.get(id);
  return stats.byName.get(String(row.name || "").toLowerCase()) || null;
}

/** One row = the gear picture, the name, the top set in range and ONE gain
    number under it (the same one Strength shows); best e1RM and session counts live in the meta line;
    everything else is on demand in the detail panel. The sparkline column
    appears on wide screens only (analytics-motion.css). Returns the row
    button only - the parent `<li>` owns the inline detail panel. */
function RosterRow({ row, stats, selected, weeks, panelId, onSelect }) {
  const ago = daysAgo(row.lastPerformed);
  const agoLabel =
    ago === 0 ? "today" : ago === 1 ? "yesterday" : `${ago} days ago`;
  const series = Array.isArray(stats?.topSetSeries) ? stats.topSetSeries : [];
  const inRange = series.length;
  const gain = liftGain(stats);
  const top = stats?.topSet ?? null;
  const best = stats?.e1rmTrend?.best ?? null;
  const heroLabel = top ? "top set" : inRange ? "top set" : "no sets in range";
  return (
    <button
      type="button"
      className={`exercise-roster-row lift-roster-row${selected ? " is-selected" : ""}${inRange ? "" : " exercise-roster-row--idle"}`}
      aria-pressed={selected}
      aria-expanded={selected}
      aria-controls={selected ? panelId : undefined}
      onClick={onSelect}
    >
      <GearIcon name={row.name} weight={top?.weight} />
      <span className="exercise-roster-main">
        <span className="exercise-roster-name">{row.name}</span>
        <span className="exercise-roster-meta muted small">
          last trained {agoLabel}
          <span aria-hidden="true"> · </span>
          {row.sessionCount} session{row.sessionCount === 1 ? "" : "s"}
          {inRange ? (
            <>
              <span aria-hidden="true"> · </span>
              {inRange} in {weeks}w
            </>
          ) : null}
          {best != null ? (
            <>
              <span aria-hidden="true"> · </span>
              best e1RM {formatEstimate(best)}
            </>
          ) : null}
        </span>
      </span>
      <span className="exercise-roster-spark" aria-hidden="true">
        {series.length > 1 ? <SparklinePlot series={series} compact /> : null}
      </span>
      <span className="exercise-roster-hero">
        <span className="exercise-roster-hero__value">
          {top
            ? `${formatWeight(top.weight)}${top.reps != null ? ` × ${formatRepsValue(top.reps)}` : ""}`
            : "-"}
        </span>
        <span className="exercise-roster-hero__delta">
          {gain ? (
            <>
              <GainNumber gain={gain} />{" "}
              {gain.kind === "effort" ? "same effort" : "top set"}
            </>
          ) : (
            heroLabel
          )}
        </span>
      </span>
    </button>
  );
}

export function ExercisesView({ weeks, scope, range, perExercise = [], exerciseParam, onExerciseParamChange }) {
  const [index, setIndex] = useState(null);
  const [indexLoading, setIndexLoading] = useState(true);
  const [indexError, setIndexError] = useState(null);
  const [query, setQuery] = useState("");
  const [rosterLens, setRosterLens] = useState("active");

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  /* Which ?exercise= the loaded detail belongs to, so a row switch never
     paints the previous exercise's numbers under the new row. */
  const [detailFor, setDetailFor] = useState(null);

  const reducedMotion = useReducedMotion();
  const selectedRowRef = useRef(null);

  const parsedExercise = useMemo(() => parseExerciseParam(exerciseParam), [exerciseParam]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIndexLoading(true);
      setIndexError(null);
      try {
        const data = await analyticsApi.getExerciseIndex({ scope });
        if (!cancelled) setIndex(data);
      } catch (err) {
        if (!cancelled) setIndexError(err);
      } finally {
        if (!cancelled) setIndexLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [scope]);

  useEffect(() => {
    if (!parsedExercise) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return undefined;
    }

    let cancelled = false;

    async function load() {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const data = await analyticsApi.getExerciseDetail({
          exerciseId: parsedExercise.exerciseId,
          userExerciseId: parsedExercise.userExerciseId,
          from: range.from,
          to: range.to,
          scope,
        });
        if (!cancelled) {
          setDetail(data);
          setDetailFor(serializeExerciseParam(parsedExercise));
        }
      } catch (err) {
        if (!cancelled) {
          setDetail(null);
          setDetailError(err);
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [parsedExercise, range.from, range.to, scope]);

  const exercises = index?.exercises ?? [];

  const lensed = useMemo(() => {
    if (rosterLens === "all") return exercises;
    // Active = lastPerformed within trailing ACTIVE_WINDOW_WEEKS (index field).
    return exercises.filter((row) => daysAgo(row.lastPerformed) <= ACTIVE_WINDOW_DAYS);
  }, [exercises, rosterLens]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return lensed;
    return lensed.filter((row) => row.name.toLowerCase().includes(q));
  }, [lensed, query]);

  const activeEmpty = rosterLens === "active" && exercises.length > 0 && lensed.length === 0;
  const rangeStats = useMemo(() => indexRangeStats(perExercise), [perExercise]);
  /* Rows with activity in the selected range float up, biggest gain first. */
  const ordered = useMemo(() => {
    const scored = filtered.map((row) => {
      const st = rangeStatsFor(row, rangeStats);
      const series = Array.isArray(st?.topSetSeries) ? st.topSetSeries : [];
      return { row, st, inRange: series.length, delta: liftGain(st)?.delta ?? null }; // sorted by the gain the row shows
    });
    scored.sort((a, b) => {
      if ((b.inRange > 0) !== (a.inRange > 0)) return b.inRange > 0 ? 1 : -1;
      const da = a.delta == null ? -Infinity : Math.abs(a.delta);
      const db = b.delta == null ? -Infinity : Math.abs(b.delta);
      if (db !== da) return db - da;
      return a.row.name.localeCompare(b.row.name);
    });
    return scored;
  }, [filtered, rangeStats]);

  /* An open lift is the picked one, however it was opened (a tap or
     ?exercise=). Closing leaves the pick alone. */
  const openRow = exerciseParam
    ? exercises.find((row) => serializeExerciseParam(row.identity) === exerciseParam)
    : null;
  const openLift = openRow ? (rangeStatsFor(openRow, rangeStats)?.exerciseId ?? null) : null;
  useEffect(() => {
    if (openLift != null) setArenaPick({ lift: openLift });
  }, [exerciseParam, openLift]);

  function selectRow(row) {
    const param = serializeExerciseParam(row.identity);
    if (param === exerciseParam) {
      onExerciseParamChange(null);
      return;
    }
    onExerciseParamChange(param);
  }

  function closeDetail() {
    onExerciseParamChange(null);
  }

  const selectedVisible = useMemo(() => {
    if (!exerciseParam) return false;
    return ordered.some(
      ({ row }) => serializeExerciseParam(row.identity) === exerciseParam
    );
  }, [ordered, exerciseParam]);

  /* Keep the open row's top below sticky chrome. Scroll only when the row
     would sit above the sticky header or low enough that its panel would
     open mostly off-screen (below ~45% of the viewport - the fixed workout
     bar and bottom nav eat the rest on a phone). Double rAF waits for a
     panel ABOVE to unmount so the list shift settles first. Closing is a
     no-op (param null). */
  useEffect(() => {
    if (!exerciseParam || !selectedVisible) return undefined;

    let cancelled = false;
    const behavior = reducedMotion ? "auto" : "smooth";
    const outer = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (cancelled) return;
        const el = selectedRowRef.current;
        if (!el) return;
        const stickyBottom = stickyHeaderBottom();
        const pad = 8;
        const top = el.getBoundingClientRect().top;
        const minTop = stickyBottom + pad;
        const maxTop = Math.max(minTop, window.innerHeight * 0.45);
        if (top >= minTop && top <= maxTop) return;
        const targetY = window.scrollY + (top - minTop);
        window.scrollTo({ top: Math.max(0, targetY), behavior });
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(outer);
    };
  }, [exerciseParam, selectedVisible, reducedMotion]);

  if (indexLoading) {
    return <LoadingState tone="skeleton" variant="list" rows={4} slowLabel="Loading your exercises…" />;
  }

  if (indexError) {
    return <ErrorMessage error={indexError} />;
  }

  if (exercises.length === 0) {
    return (
      <section className="card stack ex-empty-roster analytics-empty-surface">
        <p className="muted" style={{ margin: 0 }}>
          No exercises logged yet.
        </p>
        <ExercisesEmptyGhost />
        <p className="analytics-unlock" style={{ margin: 0 }}>
          Log a workout to build your exercise history.
        </p>
        <p className="small" style={{ margin: 0 }}>
          <Link to="/log-workout">Log your first workout</Link>
        </p>
      </section>
    );
  }

  return (
    <div className="stack exercises-view">
      <div className="row">
        <ChartTableToggle
          value={rosterLens}
          onChange={setRosterLens}
          cardName="Exercises roster"
          options={ROSTER_LENS_OPTIONS}
        />
      </div>

      <div className="exercises-search-wrap">
        <input
          type="search"
          className="exercises-search-input"
          placeholder="Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter exercises"
        />
      </div>

      {activeEmpty ? (
        <div className="stack ex-empty-roster">
          <p className="muted small" style={{ margin: 0 }}>
            Nothing trained in the last {ACTIVE_WINDOW_WEEKS} weeks.
          </p>
          <p className="small" style={{ margin: 0 }}>
            <button
              type="button"
              className="range-chip view-chip"
              onClick={() => setRosterLens("all")}
            >
              Show all
            </button>
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <p className="muted small">No exercises match &ldquo;{query.trim()}&rdquo;.</p>
      ) : (
        <ul className="exercise-roster" role="list">
          {ordered.map(({ row, st }) => {
            const key = identityKey(row.identity);
            const param = serializeExerciseParam(row.identity);
            const selected = exerciseParam === param;
            const panelId = panelDomId(key);
            return (
              <li
                key={key}
                ref={selected ? selectedRowRef : undefined}
                className={`exercise-roster-item${selected ? " is-open" : ""}`}
              >
                <RosterRow
                  row={row}
                  stats={st}
                  selected={selected}
                  weeks={weeks}
                  panelId={panelId}
                  onSelect={() => selectRow(row)}
                />
                {selected ? (
                  <ExerciseDetailPanel
                    id={panelId}
                    detail={detailFor === param ? detail : null}
                    weeks={weeks}
                    loading={detailLoading || ((detailFor !== param || !detail) && !detailError)}
                    error={detailError}
                    onClose={closeDetail}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
