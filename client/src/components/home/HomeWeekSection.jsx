import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../../styles/five-tabs.css";
import { serializeExerciseParam } from "../../lib/liftIdentity.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { sessionDisplayTitle } from "../../lib/sessionDisplay.js";
import { MX_DATA_LEAD_MS, MX_STAGGER_MS } from "../../lib/useCountUp.js";
import { formatEstimate, formatWeight } from "../../lib/weightDisplay.js";
import { daysBefore, workoutDay } from "../../lib/workoutDay.js";
import { GearIcon } from "../analytics/GearIcon.jsx";
import { deltaTone, formatCount, readWeeklyMode, weeklyFacts, writeWeeklyMode } from "../analytics/WeeklyReport.jsx";
import { CountUp } from "../motion/CountUp.jsx";
import { whenSeen } from "../motion/useHoldUntilSeen.js";
import { HomeSectionCard } from "./HomeSectionCard.jsx";
import { WeekDays } from "./WeekDays.jsx";

const change = (now, was, fresh) => {
  if (fresh) return "first week";
  const d = Number((now - was).toFixed(1));
  return d === 0 ? "same as last week" : `${d > 0 ? "+" : ""}${d} on last week`;
};
/* The record worth showing first for a lift: weight, then reps, then the estimate. */
const RANK = { weightPR: 0, repsAtWeightPR: 1, e1rmPR: 2 };
const NAME = { weightPR: "heaviest ever", repsAtWeightPR: "most reps at this weight", e1rmPR: "best estimated 1RM" };

function liftRecords(prs) {
  const by = new Map();
  for (const pr of prs ?? []) {
    const old = by.get(pr.exerciseName);
    const newer = old && new Date(pr.performedAt) > new Date(old.performedAt);
    if (!old || RANK[pr.type] < RANK[old.type] || (RANK[pr.type] === RANK[old.type] && newer)) by.set(pr.exerciseName, pr);
  }
  return [...by.values()];
}
const liftTo = (pr) => {
  const id = serializeExerciseParam({ exerciseId: pr.identity?.exerciseId, userExerciseId: pr.identity?.userExerciseId });
  return `/analytics?exercise=${encodeURIComponent(id)}&pr=${pr.type}`;
};

/* The shape it will have: the days, three numbers, a few rows. A quiet week last time holds a small place. */
function Waiting() {
  const compact = readWeeklyMode() === "compact";
  return (
    <section className={`card weekly-report wk-wait${compact ? " wk-wait--quiet" : ""}`} aria-busy="true" aria-label="Loading this week">
      <div className="skeleton__title" />
      <div className="skeleton__block" />
      {compact ? null : (
        <>
          <div className="skeleton__block" />
          <div className="skeleton__block" />
        </>
      )}
    </section>
  );
}

/** The numbers and bars play when you get to them, not while they sit below the fold. */
function Held({ children }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");
  useEffect(() => (seen ? undefined : whenSeen(ref.current, () => setSeen(true))), [seen]);
  return (
    <div ref={ref} data-hold="" data-seen={seen ? "" : undefined}>
      {children(seen)}
    </div>
  );
}

/** This week: tap a number and it opens; tap a row and you land on that exact thing. `report` is useWeeklyReport's state. */
export function HomeWeekSection({ report, sessions }) {
  const [open, setOpen] = useState(null);
  if (report.status === "loading") return <Waiting />;
  if (report.status !== "ready") return null;
  const { current, prior } = report;
  const f = weeklyFacts(current, prior);
  if (!f.currentHasData && !f.priorHasData) return null;
  writeWeeklyMode(f.currentHasData ? "full" : "compact");
  if (!f.currentHasData) {
    return (
      <HomeSectionCard id="week" title="This week" aside="last 7 days">
        <WeekDays sessions={sessions} />
        <p className="weekly-report__nudge muted small">
          No workouts yet in the last 7 days. The 7 days before, you logged {f.priorWorkouts} {f.priorWorkouts === 1 ? "workout" : "workouts"}.
        </p>
      </HomeSectionCard>
    );
  }
  const records = liftRecords(current?.prs);
  const was = new Map((prior?.perMuscle ?? []).map((m) => [m.muscle, m.effectiveSets]));
  const muscles = [...(current?.perMuscle ?? [])].sort((a, b) => b.effectiveSets - a.effectiveSets).slice(0, 5);
  const most = Math.max(1, ...muscles.map((m) => Math.max(m.effectiveSets, was.get(m.muscle) ?? 0)));
  const midnight = new Date().setHours(24, 0, 0, 0);
  const done = (sessions ?? [])
    .filter((s) => workoutDay(s) != null && daysBefore(midnight, workoutDay(s)) < 7)
    .sort((a, b) => workoutDay(b) - workoutDay(a));
  const tiles = [
    { id: "prs", label: "Records", value: String(current?.prs?.length ?? 0), sub: `on ${records.length} ${records.length === 1 ? "lift" : "lifts"}`, up: records.length > 0 },
    { id: "sets", label: "Sets", value: formatCount(f.currentSets), sub: change(f.currentSets, f.priorSets, f.priorEmpty), up: deltaTone(f.currentSets - f.priorSets, f.priorEmpty) },
    { id: "workouts", label: "Workouts", value: String(f.currentWorkouts), sub: change(f.currentWorkouts, f.priorWorkouts, f.priorEmpty), up: deltaTone(f.currentWorkouts - f.priorWorkouts, f.priorEmpty) },
  ];
  const shown = open ?? (records.length ? "prs" : "sets");

  return (
    <HomeSectionCard id="week" title="This week" aside="last 7 days">
      <Held>
        {(seen) => (
          <>
            <WeekDays sessions={sessions} />
            <div className="wk-tiles" role="tablist" aria-label="This week">
              {tiles.map((t, i) => (
                <button key={t.id} type="button" role="tab" aria-selected={shown === t.id} className="wk-tile" style={{ "--row": i }} onClick={() => setOpen(t.id)}>
                  <span className="wk-tile__label">{t.label}</span>
                  <span className={`wk-tile__value${t.up ? " is-up" : ""}`}>
                    <CountUp key={String(seen)} text={seen ? t.value : "0"} delay={MX_DATA_LEAD_MS + i * MX_STAGGER_MS} />
                  </span>
                  <span className="wk-tile__sub">{t.sub}</span>
                </button>
              ))}
            </div>
            <div className="wk-panel" key={shown} role="tabpanel">
              {shown === "prs"
                ? records.map((pr, i) => (
                    <Link key={pr.exerciseName} to={liftTo(pr)} className="wk-row" style={{ "--row": i }}>
                      <GearIcon name={pr.exerciseName} weight={pr.weight} />
                      <span className="wk-row__main">
                        <b>{pr.exerciseName}</b>
                        <span>{NAME[pr.type]}</span>
                      </span>
                      <span className="wk-row__num">
                        {pr.type === "e1rmPR" ? formatEstimate(pr.value) : `${formatWeight(pr.weight)} × ${formatRepsValue(pr.reps)}`}
                      </span>
                      <i className="wk-chev" aria-hidden="true" />
                    </Link>
                  ))
                : null}
              {shown === "prs" && !records.length ? <p className="muted small wk-none">No records yet this week.</p> : null}
              {shown === "sets" ? (
                <>
                  {muscles.map((m, i) => (
                    <Link key={m.muscle} to={`/analytics?view=muscles&muscle=${encodeURIComponent(m.muscle)}`} className="wk-row wk-row--bar" style={{ "--row": i }}>
                      <span className="wk-row__muscle">{m.muscle}</span>
                      <span className="wk-track">
                        <i className="wk-track__was" style={{ width: `${((was.get(m.muscle) ?? 0) / most) * 100}%` }} />
                        <i className="wk-track__now" style={{ width: `${(m.effectiveSets / most) * 100}%` }} />
                      </span>
                      <span className="wk-row__num">{formatCount(m.effectiveSets)}</span>
                      <i className="wk-chev" aria-hidden="true" />
                    </Link>
                  ))}
                  <p className="muted small wk-none">Thin line: the week before.</p>
                </>
              ) : null}
              {shown === "workouts"
                ? done.map((s, i) => (
                    <Link key={s.id} to={`/sessions/${s.id}`} className="wk-row wk-row--plain" style={{ "--row": i }}>
                      <span className="wk-row__main">
                        <b>{sessionDisplayTitle(s)}</b>
                        <span>{new Date(workoutDay(s)).toLocaleDateString(undefined, { weekday: "long" })}</span>
                      </span>
                      <span className="wk-row__num">
                        {s._count?.sets ?? 0} {s._count?.sets === 1 ? "set" : "sets"}
                      </span>
                      <i className="wk-chev" aria-hidden="true" />
                    </Link>
                  ))
                : null}
            </div>
          </>
        )}
      </Held>
    </HomeSectionCard>
  );
}
