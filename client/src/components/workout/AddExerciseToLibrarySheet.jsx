import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState } from "react";
import * as exerciseApi from "../../api/exerciseApi.js";
import { loadCustomGear } from "../../lib/customGear.js";
import { customGearFor } from "../../lib/liftGear.js";
import { ErrorMessage } from "../ErrorMessage.jsx";
import { GearPick } from "./GearPick.jsx";

/** Display-only grouping for the 17-muscle vocabulary from GET /exercises/muscles. */
const MUSCLE_GROUPS = [
  {
    label: "Upper body",
    muscles: [
      "chest",
      "shoulders",
      "triceps",
      "biceps",
      "forearms",
      "lats",
      "middle back",
      "traps",
      "neck",
    ],
  },
  { label: "Core", muscles: ["abdominals", "lower back"] },
  {
    label: "Lower body",
    muscles: ["quadriceps", "hamstrings", "glutes", "calves", "abductors", "adductors"],
  },
];

/* Same values the server stores in UserExercise.muscles. */
const MAIN = "primary";
const ASSIST = "secondary";
const NEXT_ROLE = { off: MAIN, [MAIN]: ASSIST, [ASSIST]: "off" };
const ROLE_LABEL = { off: "Off", [MAIN]: "Main", [ASSIST]: "Assists" };

const MATCH_LIMIT = 3;
const COPY_LIMIT = 6;
const LOOKUP_DELAY_MS = 300;
const FIRST_LOOKUP_MAX_MS = 1500;

function rolesFromLift(row) {
  const roles = {};
  for (const muscle of row.secondaryMuscles ?? []) roles[muscle] = ASSIST;
  for (const muscle of row.primaryMuscles ?? []) roles[muscle] = MAIN;
  return roles;
}

function rolesFromStored(muscles) {
  if (!muscles || typeof muscles !== "object" || Array.isArray(muscles)) return {};
  return Object.fromEntries(
    Object.entries(muscles).filter(([, role]) => role === MAIN || role === ASSIST)
  );
}

function sameRoles(a, b) {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((m) => a[m] === b[m]);
}

function LiftRow({ row, action, disabled, onSelect }) {
  const meta = [row.equipment, (row.primaryMuscles ?? []).join(", ")].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      className="add-exercise-library-sheet__match"
      disabled={disabled}
      onClick={() => onSelect(row)}
    >
      <span className="add-exercise-library-sheet__match-text">
        <span className="add-exercise-library-sheet__match-name">{row.name}</span>
        <span className="muted small">
          {row.source === "userExercise" ? "Your exercise" : meta}
        </span>
      </span>
      <span className="add-exercise-library-sheet__match-action">{action}</span>
    </button>
  );
}

/** Search for a lift to copy the muscles from, when the guess is missing or wrong. */
function CopyMuscles({ onPick, onCancel }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const trimmed = query.trim();
    const timer = setTimeout(async () => {
      if (trimmed.length < 2) {
        setRows(null);
        return;
      }
      try {
        const data = await exerciseApi.searchExercises(trimmed, { limit: COPY_LIMIT });
        if (!cancelled) setRows(data?.results ?? []);
      } catch {
        if (!cancelled) setRows([]);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="add-exercise-library-sheet__copy">
      <input
        type="search"
        aria-label="Search for an exercise to copy muscles from"
        placeholder="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          // Enter here must not submit the exercise.
          if (e.key === "Enter") e.preventDefault();
        }}
        autoComplete="off"
        autoFocus
      />
      {(rows ?? []).map((row) => (
        <LiftRow
          key={`${row.source}-${row.exerciseId ?? row.userExerciseId}`}
          row={row}
          action="Copy"
          onSelect={onPick}
        />
      ))}
      {rows?.length === 0 ? <p className="muted small">Nothing found.</p> : null}
      <button type="button" className="add-exercise-library-sheet__escape" onClick={onCancel}>
        Back to muscles
      </button>
    </div>
  );
}

/* Mounted fresh on every open, so nothing carries over from the last exercise. */
function Sheet({
  initialName,
  sessionExerciseId,
  context,
  isEdit,
  exercise,
  onClose,
  onLink,
  onCreateCommitted,
  onSaved,
}) {
  const isLibrary = context === "library";
  // Completed sessions are locked server-side: no rename or link, create only.
  const isCompleted = context === "completed";
  const canUseExisting = !isEdit && !isCompleted && (isLibrary || Boolean(sessionExerciseId));

  const titleId = useId();
  const nameInputRef = useRef(null);
  const sheetRef = useRef(null);
  const mountedRef = useRef(false);

  const [startName] = useState(() => String((isEdit ? exercise?.name : initialName) ?? "").trim());
  const [startRoles] = useState(() => (isEdit ? rolesFromStored(exercise?.muscles) : {}));
  const [name, setName] = useState(startName);
  const [chosen, setChosen] = useState(startRoles);
  // Once the lifter picks muscles, a new guess never replaces them.
  const [picked, setPicked] = useState(isEdit);
  const [copiedFrom, setCopiedFrom] = useState(null);
  // The known lift this name is most like: it fills in the muscles and the gear.
  const [similar, setSimilar] = useState(null);
  // The name that guess was made for: one still on its way must not be saved under a new name.
  const [similarFor, setSimilarFor] = useState(null);
  const roles = picked ? chosen : rolesFromLift(similar ?? {});
  const filledFrom = picked ? copiedFrom : similar?.name;
  const startGear = (isEdit && exercise?.gear) || null;
  const [gear, setGear] = useState(startGear);
  const [copyOpen, setCopyOpen] = useState(false);

  const [matches, setMatches] = useState({ rows: [], fuzzy: false });
  const [tracked, setTracked] = useState(null);
  // Hold the picker back until the first lookup lands, so it never moves under a thumb.
  const [ready, setReady] = useState(isEdit || !startName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const trimmedName = name.trim();
  const exerciseId = exercise?.id;

  useEffect(() => {
    mountedRef.current = true;
    // Leave the keyboard down when there is a name already: the rest is taps.
    (startName ? sheetRef : nameInputRef).current?.focus();
    const timer = setTimeout(() => setReady(true), FIRST_LOOKUP_MAX_MS);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      mountedRef.current = false;
      clearTimeout(timer);
      document.body.style.overflow = overflow;
    };
  }, [startName]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Is this name already a lift, and if not, which one is it most like?
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      async () => {
        if (!trimmedName) {
          setMatches({ rows: [], fuzzy: false });
          setTracked(null);
          setSimilar(null);
          setSimilarFor("");
          return;
        }
        const [found, resolved, like] = await Promise.all([
          canUseExisting
            ? exerciseApi.searchExercises(trimmedName, { limit: MATCH_LIMIT }).catch(() => null)
            : null,
          exerciseApi.resolveExerciseNames([trimmedName]).catch(() => null),
          exerciseApi
            .getSimilarExercise(trimmedName, { excludeId: isEdit ? exerciseId : null })
            .catch(() => null),
        ]);
        if (cancelled) return;
        setMatches({ rows: found?.results ?? [], fuzzy: Boolean(found?.fuzzy) });
        const row = resolved?.results?.[0];
        const isItself =
          isEdit &&
          row?.source === "userExercise" &&
          Number(row.userExerciseId) === Number(exerciseId);
        const same = like?.existing;
        if (row?.resolved && row.canonicalName && !isItself) setTracked(row);
        else if (same) {
          setTracked({
            canonicalName: same.name,
            catalogId: same.exerciseId,
            userExerciseId: same.userExerciseId,
          });
        } else setTracked(null);
        setSimilar(like?.similar ?? null);
        setSimilarFor(trimmedName);
        setReady(true);
      },
      trimmedName === startName ? 0 : LOOKUP_DELAY_MS
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedName, startName, canUseExisting, isEdit, exerciseId]);

  function tapMuscle(muscle) {
    setPicked(true);
    setCopiedFrom(null);
    setError(null);
    const { [muscle]: role = "off", ...rest } = roles;
    const next = NEXT_ROLE[role];
    setChosen(next === "off" ? rest : { ...rest, [muscle]: next });
  }

  function copyFrom(row) {
    setPicked(true);
    setChosen(rolesFromLift(row));
    setCopiedFrom(row.name);
    setCopyOpen(false);
  }

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
      if (mountedRef.current) onClose();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  function applyExisting(lift) {
    return run(() =>
      onLink?.({
        ...(isLibrary ? {} : { sessionExerciseId }),
        name: lift.name,
        exerciseId: lift.exerciseId ?? undefined,
        userExerciseId: lift.userExerciseId ?? undefined,
      })
    );
  }

  const nameDiffers = trimmedName !== startName;
  const rolesDiffer = !sameRoles(roles, startRoles);
  const hasMain = Object.values(roles).includes(MAIN);
  const canSubmit =
    Boolean(trimmedName) &&
    hasMain &&
    (picked || similarFor === trimmedName) &&
    !tracked &&
    !busy &&
    ready &&
    (!isEdit || nameDiffers || rolesDiffer || gear !== startGear);

  function submit() {
    if (!canSubmit) return undefined;
    return run(async () => {
      if (isEdit) {
        const patch = {};
        if (nameDiffers) patch.name = trimmedName;
        if (rolesDiffer) patch.muscles = roles;
        if (gear !== startGear) patch.gear = gear;
        const data = await exerciseApi.updateCustomExercise(exerciseId, patch);
        if (data?.userExercise) onSaved?.(data.userExercise);
        void loadCustomGear();
        return;
      }
      const data = await exerciseApi.createCustomExercise({ name: trimmedName, muscles: roles, gear });
      void loadCustomGear();
      try {
        await onCreateCommitted?.({
          name: trimmedName,
          ...(isCompleted ? {} : { userExerciseId: data?.userExercise?.id ?? null }),
        });
      } catch {
        // Best effort: the exercise exists and its name still resolves to it.
      }
    });
  }

  let hint = isEdit ? null : "Counts toward your analytics, past workouts included.";
  if (!trimmedName) hint = "Give it a name.";
  else if (tracked) hint = null;
  else if (ready && !hasMain) hint = "Pick at least one main muscle.";
  else if (isEdit && nameDiffers) hint = "Past workouts will show the new name.";

  return (
    <div ref={sheetRef} tabIndex={-1} className="add-exercise-library-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="add-exercise-library-sheet__backdrop"
        aria-label="Close"
        onClick={onClose}
      />
      <form
        className="add-exercise-library-sheet__card card"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="add-exercise-library-sheet__header">
          <h2 id={titleId} className="add-exercise-library-sheet__title">
            {isEdit ? "Edit exercise" : "New exercise"}
          </h2>
          <button
            type="button"
            className="add-exercise-library-sheet__close btn btn-ghost"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="add-exercise-library-sheet__body">
          <label className="add-exercise-library-sheet__name-field">
            <span className="small">Name</span>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              onKeyDown={(e) => {
                // "Done" puts the keyboard away. Only the button saves.
                if (e.key !== "Enter") return;
                e.preventDefault();
                e.currentTarget.blur();
              }}
              autoComplete="off"
              enterKeyHint="done"
            />
          </label>

          {tracked ? (
            <div className="add-exercise-library-sheet__already-tracked">
              <p className="small">
                You already have this one: <strong>{tracked.canonicalName}</strong>
                {isCompleted
                  ? ". To count these sets, reopen the workout and change the name to it."
                  : null}
              </p>
              {canUseExisting ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={busy}
                  onClick={() =>
                    void applyExisting({
                      name: tracked.canonicalName,
                      exerciseId: tracked.catalogId,
                      userExerciseId: tracked.userExerciseId,
                    })
                  }
                >
                  Use it
                </button>
              ) : null}
            </div>
          ) : null}

          {!tracked && matches.rows.length > 0 ? (
            <section className="add-exercise-library-sheet__section">
              <h3 className="add-exercise-library-sheet__label">
                {matches.fuzzy ? "Did you mean" : "Is it one of these?"}
              </h3>
              {matches.rows.map((row) => (
                <LiftRow
                  key={`${row.source}-${row.exerciseId ?? row.userExerciseId}`}
                  row={row}
                  action="Use"
                  disabled={busy}
                  onSelect={(lift) => void applyExisting(lift)}
                />
              ))}
            </section>
          ) : null}

          {ready && !tracked ? (
            <section className="add-exercise-library-sheet__section">
              <h3 className="add-exercise-library-sheet__label">What it works</h3>
              <p className="muted small" aria-live="polite">
                {copyOpen
                  ? "Pick a similar exercise to copy its muscles."
                  : `${filledFrom ? `Filled in from ${filledFrom}. ` : ""}Tap for main, again for assists.`}
              </p>
              {copyOpen ? (
                <CopyMuscles onPick={copyFrom} onCancel={() => setCopyOpen(false)} />
              ) : (
                <>
                  {MUSCLE_GROUPS.map((group) => (
                    <div
                      key={group.label}
                      role="group"
                      aria-label={group.label}
                      className="add-exercise-library-sheet__muscle-chips"
                    >
                      {group.muscles.map((muscle) => {
                        const role = roles[muscle] ?? "off";
                        return (
                          <button
                            key={muscle}
                            type="button"
                            className={`add-exercise-library-sheet__chip add-exercise-library-sheet__chip--${role}`}
                            aria-pressed={role !== "off"}
                            aria-label={`${muscle}: ${ROLE_LABEL[role]}`}
                            onClick={() => tapMuscle(muscle)}
                          >
                            {muscle}
                            {role !== "off" ? (
                              <span className="add-exercise-library-sheet__chip-badge">
                                {ROLE_LABEL[role]}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  <button
                    type="button"
                    className="add-exercise-library-sheet__escape"
                    onClick={() => setCopyOpen(true)}
                  >
                    Copy from another exercise
                  </button>
                  <GearPick
                    value={gear}
                    auto={customGearFor({ name: trimmedName, like: similar?.name })}
                    onChange={setGear}
                  />
                </>
              )}
            </section>
          ) : null}
          {!ready ? <p className="muted small">Looking it up…</p> : null}
        </div>

        <div className="add-exercise-library-sheet__footer">
          {error ? <ErrorMessage error={error} /> : null}
          {hint ? <p className="muted small">{hint}</p> : null}
          <button type="submit" className="btn" disabled={!canSubmit} aria-busy={busy}>
            {isEdit ? (busy ? "Saving…" : "Save changes") : busy ? "Adding…" : "Add exercise"}
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Create or edit a custom exercise.
 *
 * context: "live" | "completed" (logger, needs sessionExerciseId to link) or
 * "library" (builder / import: no session row, onLink gets the name and ids).
 */
export function AddExerciseToLibrarySheet({
  open,
  initialName = "",
  sessionExerciseId = null,
  context = "live",
  mode = "create",
  exercise = null,
  onClose,
  onLink,
  onCreateCommitted,
  onSaved,
}) {
  if (!open) return null;
  const isEdit = mode === "edit";
  return createPortal(
    <Sheet
      key={isEdit ? `edit-${exercise?.id}` : `new-${initialName}`}
      initialName={initialName}
      sessionExerciseId={sessionExerciseId}
      context={context}
      isEdit={isEdit}
      exercise={exercise}
      onClose={onClose}
      onLink={onLink}
      onCreateCommitted={onCreateCommitted}
      onSaved={onSaved}
    />,
    document.body
  );
}
