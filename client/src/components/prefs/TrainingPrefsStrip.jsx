import { useEffect, useRef, useState } from "react";
import { setTrainingPref, useTrainingPrefs } from "../../lib/trainingPrefs.js";
import { TrainingPrefsSheet } from "./TrainingPrefsSheet.jsx";
import "../../styles/training-prefs.css";

/** Hotbar for logging setup. Under Arena the live logger renders it under its
 *  one row with `edit={false}` - the row's Setup button opens the sheet, which
 *  also holds the layout switch (Seth, Nov 14: the quick toggles came back,
 *  no Table chip; ARENA-ROUND-1 item 9 amended) and `timer` adds the rest
 *  timer's on / off chip. */
export function TrainingPrefsStrip({ effortSignal, effortNote, edit = true, onEdit = null, timer = false } = {}) {
  const prefs = useTrainingPrefs();
  const editRef = useRef(null);
  const [open, setOpen] = useState(false);
  const wasOpenRef = useRef(false);
  const resolvedEffort = effortSignal === undefined ? prefs.effortSignal : effortSignal;
  const showScale = resolvedEffort === "rir" || resolvedEffort === "rpe";
  const scaleLocked = Boolean(effortNote);

  useEffect(() => {
    if (wasOpenRef.current && !open) editRef.current?.focus();
    wasOpenRef.current = open;
  }, [open]);

  function onScaleTap(next) {
    if (resolvedEffort === next) return;
    if (scaleLocked) {
      if (onEdit) onEdit();
      else setOpen(true);
      return;
    }
    setTrainingPref("effortSignal", next);
  }

  return (
    <>
      <div className="training-prefs-strip" role="group" aria-label="Logging setup">
        {showScale ? (
          <span className="training-prefs-pair">
            <button
              type="button"
              className={`training-prefs-chip${resolvedEffort === "rir" ? " training-prefs-chip--lit" : ""}`}
              aria-pressed={resolvedEffort === "rir"}
              onClick={() => onScaleTap("rir")}
            >
              RIR
            </button>
            <button
              type="button"
              className={`training-prefs-chip${resolvedEffort === "rpe" ? " training-prefs-chip--lit" : ""}`}
              aria-pressed={resolvedEffort === "rpe"}
              onClick={() => onScaleTap("rpe")}
            >
              RPE
            </button>
          </span>
        ) : null}
        <button
          type="button"
          className={`training-prefs-chip${prefs.useExerciseNotes ? " training-prefs-chip--lit" : ""}`}
          aria-pressed={prefs.useExerciseNotes}
          onClick={() => setTrainingPref("useExerciseNotes", !prefs.useExerciseNotes)}
          aria-label="Exercise notes"
        >
          <span className="chip-wide">Exercise notes</span>
          <span className="chip-narrow">Notes</span>
        </button>
        <button
          type="button"
          className={`training-prefs-chip${prefs.mirrorLast ? " training-prefs-chip--lit" : ""}`}
          aria-pressed={prefs.mirrorLast}
          onClick={() => setTrainingPref("mirrorLast", !prefs.mirrorLast)}
        >
          Repeat last
        </button>
        {timer ? (
          <button
            type="button"
            className={`training-prefs-chip${prefs.dropSets ? " training-prefs-chip--lit" : ""}`}
            aria-pressed={prefs.dropSets}
            onClick={() => setTrainingPref("dropSets", !prefs.dropSets)}
          >
            Drop sets
          </button>
        ) : null}
        {timer ? (
          <button
            type="button"
            className={`training-prefs-chip${prefs.restTimer?.enabled ? " training-prefs-chip--lit" : ""}`}
            aria-pressed={Boolean(prefs.restTimer?.enabled)}
            aria-label="Rest timer"
            onClick={() =>
              setTrainingPref("restTimer", { ...prefs.restTimer, enabled: !prefs.restTimer?.enabled })
            }
          >
            Timer
          </button>
        ) : null}
        {edit ? (
          <button
            ref={editRef}
            type="button"
            className="training-prefs-strip__edit"
            onClick={() => setOpen(true)}
          >
            Edit
          </button>
        ) : null}
      </div>
      {edit ? (
        <TrainingPrefsSheet
          open={open}
          onClose={() => setOpen(false)}
          effortNote={effortNote}
        />
      ) : null}
    </>
  );
}
