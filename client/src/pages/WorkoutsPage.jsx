import { useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/arena-pages.css";
import "../styles/analytics-motion.css";
import "../styles/five-tabs.css";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { HistoryGlance, WeekLine } from "../components/glance/HistoryGlance.jsx";
import { ViewSwitch } from "../components/lifts/ViewSwitch.jsx";
import { useSlideIn } from "../components/motion/useSlideIn.js";
import { HistoryList } from "../components/workouts/HistoryList.jsx";
import { SavedWorkouts } from "../components/workouts/SavedWorkouts.jsx";
import { lastSevenDays } from "../lib/glanceFacts.js";
import { rowFacts } from "../lib/historyRow.js";
import { weekStreak } from "../lib/profileStats.js";
import { compareSessionsByRecentActivity } from "../lib/sessionDisplay.js";
import { useHistory } from "../lib/useMyWorkouts.js";
import { loadWeightUnit } from "../lib/weightUnitPref.js";

const VIEWS = [
  ["done", "History"],
  ["saved", "Saved"],
];

/**
 * Workouts: what you did (blocks included), and the ones you saved to do again.
 * `warm`: drawn unseen for its picture (TabWarm.jsx), from the workouts the app has just loaded.
 */
export function WorkoutsPage({ warm = false }) {
  const [params, setParams] = useSearchParams();
  const view = params.get("show") === "saved" ? "saved" : "done";
  const { sessions, loaded, loading, error, load } = useHistory({ still: warm });
  const glanceRef = useRef(null);
  const slide = useSlideIn(view === "done" ? 0 : 1);
  const unit = loadWeightUnit();
  const finished = sessions.filter((s) => s?.completedAt);
  const sets = sessions.reduce((sum, s) => sum + (s?._count?.sets ?? 0), 0);
  const week = useMemo(() => lastSevenDays(sessions), [sessions]);
  const streak = useMemo(() => weekStreak(sessions), [sessions]);
  const newest = useMemo(
    () => [...sessions].sort(compareSessionsByRecentActivity).find((s) => s.completedAt) ?? null,
    [sessions]
  );

  return (
    <GlancePage
      className="stack sessions-page workouts-page"
      label="Workouts at a glance"
      loading={!loaded && !error && view === "done"}
      elsewhere={view !== "done"}
      glance={
        newest && !error && view === "done" ? (
          <HistoryGlance week={week} streak={streak} session={newest} row={rowFacts(newest, unit)} unit={unit} linkRef={glanceRef} />
        ) : null
      }
    >
      <h1 className="page-title">Workouts</h1>
      <ViewSwitch views={VIEWS} view={view} onView={(v) => setParams(v === "saved" ? { show: "saved" } : {}, { replace: true })} label="Workouts" />
      <div ref={slide} className="workouts-page__view">
        {view === "saved" ? (
          <SavedWorkouts />
        ) : (
          <>
            <ErrorMessage error={error} />
            {!loaded && loading ? <LoadingState tone="skeleton" variant="history" rows={5} slowLabel="Taking longer than usual…" /> : null}
            {loaded && !sessions.length ? (
              <p className="muted">
                Nothing yet. Start one from <Link to="/">Home</Link>, and every workout you finish lands here.
              </p>
            ) : null}
            {finished.length ? (
              <p className="week-line">
                <WeekLine week={week} streak={streak} />
              </p>
            ) : null}
            {loaded ? <HistoryList sessions={sessions} glanceRef={glanceRef} /> : null}
            {loaded || error ? (
              <p className="workouts-page__end muted small">
                <span aria-live="polite">
                  {finished.length ? `${finished.length} finished ${finished.length === 1 ? "workout" : "workouts"}, ${sets} sets logged` : ""}
                </span>
                <button className="btn btn-secondary btn--toolbar" type="button" onClick={() => void load()} disabled={loading}>
                  Refresh
                </button>
              </p>
            ) : null}
          </>
        )}
      </div>
    </GlancePage>
  );
}
