import "../../../styles/analytics-blocks.css";
import { Link } from "react-router-dom";
import { Cascade } from "../../motion/Cascade.jsx";
import { finishLine } from "../../../lib/blockView.js";
import { BlockBoard } from "./BlockBoard.jsx";
import { BlockHead } from "./BlockHead.jsx";
import { BlockLifts } from "./BlockLifts.jsx";
import { BlockPulse } from "./BlockPulse.jsx";
import { shortDate } from "./format.js";

/**
 * Analytics for one block, drawn as the block's own plan sheet: graph paper,
 * square corners and the block pages' condensed type, so it never reads as
 * the regular view. One code throughout: dashed = planned, solid = done,
 * shaded = forecast. Two pages: Lifts (the graphs) and Days (the board).
 */
export function BlockScopeView({ summary, runs, loading, tab, onTab, onSelectRun, onOpenLift, onRegular }) {
  const hasLogged =
    summary.progress.daysDone > 0 || summary.weeks.some((w) => (w.loggedSets ?? 0) > 0);
  const off = summary.offBlockWorkouts ?? 0;
  const finish = summary.run.endedAt ? null : finishLine(summary.outlook?.finish, shortDate);

  return (
    <Cascade className={`stack analytics-content analytics-view ba-view mx-fade-in${loading ? " is-refreshing" : ""}`}>
      <BlockHead summary={summary} runs={runs} onSelectRun={onSelectRun} tab={tab} onTab={onTab} />
      {!hasLogged ? (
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
      ) : null}
      {tab === "days" ? (
        <section key="days" className="card ba-sheet ba-paper">
          <BlockBoard summary={summary} />
          {finish ? <p className="ba-head__finish">{finish}</p> : null}
        </section>
      ) : (
        <BlockLifts key="lifts" lifts={summary.lifts} execution={summary.onPlan?.fidelity} onOpen={onOpenLift} />
      )}
      {tab !== "days" && hasLogged ? <BlockPulse summary={summary} /> : null}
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
