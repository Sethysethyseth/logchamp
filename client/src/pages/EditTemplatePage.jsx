/**
 * Edit persisted workout templates. Block templates use EditBlockTemplatePage.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as templateApi from "../api/templateApi.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { RirRpeToggleRow } from "../components/templates/RirRpeToggleRow.jsx";
import { ViewModeToggle } from "../components/templates/ViewModeToggle.jsx";
import { WorkoutBuilder } from "../components/templates/WorkoutBuilder.jsx";
import { WorkoutTemplateTableView } from "../components/templates/WorkoutTemplateTableView.jsx";
import {
  exercisesToTemplateApi,
  templateToBuilderExercises,
} from "../components/templates/workoutBuilderState.js";
import { PUBLIC_PROGRAMS } from "../lib/featureFlags.js";

/** Map stored useRIR/useRPE booleans to the either-or signal. RIR wins when both. */
function storedBooleansToSignal(useRIR, useRPE) {
  if (useRIR) return "rir";
  if (useRPE) return "rpe";
  return null;
}

/** Shared F2 required-choice prompt for legacy both-false templates. */
export const EFFORT_SIGNAL_REQUIRED_CHOICE_HINT =
  "Two sets of 10 can be worlds apart - one taken to the limit, one with five reps left. Effort is how LogChamp tells them apart. Choose RIR or RPE before saving.";

export function EditTemplatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const templateId = Number(id);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [workoutExercises, setWorkoutExercises] = useState(null);
  const [effortSignal, setEffortSignal] = useState(null);
  const useRIR = effortSignal === "rir";
  const useRPE = effortSignal === "rpe";
  const [useTemplateDescription, setUseTemplateDescription] = useState(false);
  const [useExerciseNotes, setUseExerciseNotes] = useState(false);
  const [useSetNotes, setUseSetNotes] = useState(false);
  const [viewMode, setViewMode] = useState("builder");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!Number.isInteger(templateId) || templateId <= 0) {
        setError(new Error("Invalid template id."));
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await templateApi.getTemplate(templateId);
        if (cancelled) return;
        const t = data.template;
        setName(t.name || "");
        setDescription(t.description || "");
        setIsPublic(Boolean(t.isPublic));
        setEffortSignal(storedBooleansToSignal(Boolean(t.useRIR), Boolean(t.useRPE)));
        setUseTemplateDescription(Boolean(String(t.description ?? "").trim()));
        const exercises = templateToBuilderExercises(t);
        setWorkoutExercises(exercises);
        setUseExerciseNotes(exercises.some((e) => String(e.notes ?? "").trim() !== ""));
        setUseSetNotes(
          exercises.some((e) =>
            (e.sets || []).some((s) => String(s.notes ?? "").trim() !== "")
          )
        );
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [templateId]);

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!name.trim()) {
        setError(new Error("Template name is required."));
        return;
      }
      if (effortSignal == null) {
        setError(new Error("Choose RIR or RPE before saving."));
        return;
      }
      const exercises = exercisesToTemplateApi(workoutExercises);
      const invalid = exercises.some((ex) => !ex.exerciseName);
      if (invalid) {
        setError(new Error("Each exercise needs a name."));
        return;
      }
      await templateApi.updateTemplate(templateId, {
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        isPublic,
        useRIR,
        useRPE,
        exercises,
      });
      navigate("/sessions?show=saved");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const effortSignalRequired = effortSignal == null;

  if (loading) {
    return <LoadingState tone="skeleton" variant="session" rows={3} slowLabel="Taking longer than usual…" />;
  }

  if (!workoutExercises) {
    return (
      <div className="stack">
        <ErrorMessage error={error} />
        <Link className="btn" to="/sessions?show=saved">
          Back to saved workouts
        </Link>
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="row">
        <div>
          <h1>Edit workout template</h1>
          <p className="muted">Update exercises{PUBLIC_PROGRAMS ? " and visibility" : ""}; changes apply to this template only.</p>
        </div>
        <Link className="btn btn-secondary" to="/sessions?show=saved">
          Cancel
        </Link>
      </div>

      <ErrorMessage error={error} />

      <form className="card stack" onSubmit={onSubmit}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>

        {useTemplateDescription ? (
          <label>
            Description (optional)
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. upper day"
            />
          </label>
        ) : null}

        {PUBLIC_PROGRAMS ? (
          <label style={{ fontWeight: 600 }}>
            <span>Public</span>
            <label className="checkbox-inline" style={{ fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span className="muted small">
                Visible to others for clone/start. <strong>Beta:</strong> community sharing is still in progress.
              </span>
            </label>
          </label>
        ) : null}

        <div className="template-options-grid">
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={useTemplateDescription}
              onChange={(e) => setUseTemplateDescription(e.target.checked)}
            />
            <span>Workout description</span>
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={useExerciseNotes}
              onChange={(e) => setUseExerciseNotes(e.target.checked)}
            />
            <span>Exercise notes</span>
          </label>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={useSetNotes}
              onChange={(e) => setUseSetNotes(e.target.checked)}
            />
            <span>Set notes</span>
          </label>
        </div>

        <div className="quick-log-display-prefs stack">
          <RirRpeToggleRow
            value={effortSignal}
            onChange={setEffortSignal}
            showNudge={false}
          />
          {effortSignalRequired ? (
            <span className="field-hint-warn">{EFFORT_SIGNAL_REQUIRED_CHOICE_HINT}</span>
          ) : null}
        </div>

        <ViewModeToggle value={viewMode} onChange={setViewMode} />

        {viewMode === "builder" ? (
          <WorkoutBuilder
            exercises={workoutExercises}
            onExercisesChange={setWorkoutExercises}
            useRIR={useRIR}
            useRPE={useRPE}
            useExerciseNotes={useExerciseNotes}
            useSetNotes={useSetNotes}
            showSetCountSelect
          />
        ) : (
          <WorkoutTemplateTableView
            exercises={workoutExercises}
            useRIR={useRIR}
            useRPE={useRPE}
            useExerciseNotes={useExerciseNotes}
            useSetNotes={useSetNotes}
          />
        )}

        <div className="row">
          <button className="btn" disabled={submitting || effortSignalRequired}>
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
