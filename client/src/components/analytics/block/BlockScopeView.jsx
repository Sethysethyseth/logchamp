import "../../../styles/analytics-blocks.css";
import { Link } from "react-router-dom";
import { Cascade } from "../../motion/Cascade.jsx";
import { BlockHead } from "./BlockHead.jsx";
import { BlockLifts } from "./BlockLifts.jsx";
import { BlockPulse } from "./BlockPulse.jsx";

/**
 * Analytics for one block, drawn as the block's own plan sheet: graph paper,
 * square corners and the block pages' condensed type, so it never reads as
 * the regular view. One code throughout: dashed = planned, solid = done,
 * shaded = forecast. The Execution card comes in as children.
 */
export function BlockScopeView({ summary, runs, loading, onSelectRun, onOpenLift, onRegular, children }) {
  const hasLogged =
    summary.progress.daysDone > 0 || summary.weeks.some((w) => (w.loggedSets ?? 0) > 0);
  const off = summary.offBlockWorkouts ?? 0;

  return (
    <Cascade className={`stack analytics-content analytics-view ba-view mx-fade-in${loading ? " is-refreshing" : ""}`}>
      <BlockHead summary={summary} runs={runs} onSelectRun={onSelectRun} />
      {hasLogged ? (
        <BlockPulse summary={summary} />
      ) : (
        <section className="card ba-sheet">
          <h2 className="ba-title">Nothing logged from this block yet</h2>
          <p className="muted small ba-empty">
            {summary.run.endedAt
              ? "This run ended before a workout was logged from it."
              : "Train a day and the board fills in. After two weeks each lift gets a forecast."}
          </p>
          {summary.run.endedAt ? null : (
            <Link className="btn ba-empty__go" to="/blocks/current">
              Open block
            </Link>
          )}
        </section>
      )}
      <BlockLifts lifts={summary.lifts} onOpen={onOpenLift} />
      {hasLogged ? children : null}
      {off > 0 ? (
        <p className="muted small ba-scope-note">
          {off} regular {off === 1 ? "workout" : "workouts"} during this block not counted here.{" "}
          <button type="button" className="ba-link" onClick={onRegular}>
            See regular
          </button>
        </p>
      ) : null}
    </Cascade>
  );
}
