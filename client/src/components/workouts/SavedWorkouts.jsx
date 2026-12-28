import { Link } from "react-router-dom";
import { buildExecutionVerdict } from "../../lib/executionVerdict.js";
import { useSaved } from "../../lib/useMyWorkouts.js";
import { LoadingState } from "../LoadingState.jsx";
import { ExecutionSection } from "../analytics/AnalyticsSections.jsx";
import { ActingNotes } from "../library/ActingNotes.jsx";
import { LibraryExerciseCard } from "../library/LibraryExerciseCard.jsx";
import { LibraryWorkoutCard } from "../library/LibraryWorkoutCard.jsx";
import { SavedRow } from "../library/SavedRow.jsx";
import { Fold } from "../lifts/Fold.jsx";

const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/* One short word on how a lift went against the plan. */
const word = (e) => {
  if (!e) return null;
  if (buildExecutionVerdict(e) === "executed right on plan") return "on plan";
  if (e.volumeAdherence != null && e.volumeAdherence < 1) return "fewer sets";
  if (e.loadAdherence != null && e.loadAdherence < 0.97) return "lighter";
  if (e.loadAdherence != null && e.loadAdherence > 1.03) return "heavier";
  return "close to plan";
};

const target = (l) => {
  if (l.targetSets && l.targetReps) return `${l.targetSets} × ${l.targetReps}`;
  return l.targetSets ? count(l.targetSets, "set") : "";
};

/** The workouts you saved to do again: their lifts, how they went against the plan, and your own exercises. */
export function SavedWorkouts() {
  const my = useSaved();
  const how = new Map(my.execution.map((e) => [e.exerciseId, word(e)]));
  const onPlan = my.execution.filter((e) => word(e) === "on plan").length;
  if (!my.workouts && !my.failed) return <LoadingState tone="skeleton" variant="library" rows={3} slowLabel="Taking longer than usual…" />;

  return (
    <div className="analytics-page sv">
      <ActingNotes acting={my} />
      {my.failed ? (
        <button type="button" className="btn btn-secondary" onClick={() => void my.load()}>
          Try again
        </button>
      ) : null}
      <section className="li-group">
        {my.workouts?.length ? (
          <ul className="bk bk-lib">
            {my.workouts.map((w) => {
              const lifts = w.exercises ?? [];
              const hit = lifts.filter((l) => how.get(l.exerciseId) === "on plan").length;
              return (
                <SavedRow
                  key={w.id}
                  name={w.name}
                  line={`${count(lifts.length, "exercise")}${hit ? `, ${hit} on plan` : ""}`}
                  tag={my.current?.kind === "workout" && my.current.id === w.id ? "First" : null}
                >
                  <LibraryWorkoutCard
                    bare
                    workout={w}
                    busy={my.busy}
                    isActing={my.key === `workout:${w.id}`}
                    actingAction={my.action}
                    onStart={my.start}
                    onSetCurrent={my.makeCurrent}
                    onTogglePublic={my.togglePublic}
                    onDelete={my.remove}
                  >
                    <ul className="sv-lifts">
                      {lifts.map((l) => (
                        <li key={l.id}>
                          <span>
                            {l.exerciseName}
                            <span>{target(l)}</span>
                          </span>
                          <em>{how.get(l.exerciseId) ?? "not done yet"}</em>
                        </li>
                      ))}
                    </ul>
                  </LibraryWorkoutCard>
                </SavedRow>
              );
            })}
          </ul>
        ) : my.workouts ? (
          <p className="muted bl-none">Nothing saved yet. Build a workout here, or save one after you finish it.</p>
        ) : null}
        <div className="bl-new">
          <Link className="btn btn-secondary" to="/create-template?type=workout">
            New saved workout
          </Link>
        </div>
      </section>
      <div className="lp__folds">
        {my.workouts?.length ? (
          <Fold title="Plan and what you did" value={my.execution.length ? `${onPlan} of ${count(my.execution.length, "lift")} on plan` : ""}>
            <ExecutionSection execution={my.execution} />
          </Fold>
        ) : null}
        {my.exercises ? (
          <Fold title="Your own exercises" value={my.exercises.length || "none"}>
            {my.exercises.length ? (
              <div className="bk bk-lib bk-lib-list">
                {my.exercises.map((x) => (
                  <LibraryExerciseCard
                    key={x.id}
                    exercise={x}
                    busy={my.busy}
                    isActing={my.key === `exercise:${x.id}`}
                    actingAction={my.action}
                    onDelete={my.removeExercise}
                    onUpdated={my.updatedExercise}
                  />
                ))}
              </div>
            ) : (
              <p className="muted">
                Add one from the exercise search while you build a block or workout, or tap &quot;Not tracked - add?&quot; on a lift
                while you train.
              </p>
            )}
          </Fold>
        ) : null}
      </div>
    </div>
  );
}
