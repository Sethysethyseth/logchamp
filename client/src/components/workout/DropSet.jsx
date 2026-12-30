import "../../styles/drop-sets.css";
import { GlyphIcon } from "../GlyphIcon.jsx";
import { dropGain, lifted, realDrops, stepsOf } from "../../lib/dropSets.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatWeight, plainWeight } from "../../lib/weightDisplay.js";

/** The button on top of an exercise. It says which set it will act on. */
export function DropSetButton({ setLabel, open, on, disabled, onClick }) {
  return (
    <button
      type="button"
      className={`drop-btn${open ? " is-open" : ""}`}
      aria-pressed={open}
      aria-label={open ? `End the drop set, set ${setLabel}` : on ? `Edit the drop set, set ${setLabel}` : `Make set ${setLabel} a drop set`}
      disabled={disabled}
      onClick={onClick}
    >
      {/* Steps going down, and an arrow. */}
      <svg viewBox="0 0 26 22" aria-hidden="true">
        <path d="M2 4h6v6h6v6h5" />
        <path className="drop-btn__arrow" d="M21 3v10M17 9.5l4 4 4-4" />
      </svg>
      <span>
        <b>{open ? "End" : on ? "Edit" : "Drop"}</b>
        <i>set {setLabel}</i>
      </span>
    </button>
  );
}

/** A finished drop set: its steps as a staircase, and how it did against last time's. */
export function DropSteps({ set, last }) {
  const steps = stepsOf(set);
  const most = Math.max(...steps.map((s) => s.weight));
  const gain = last ? Math.round(dropGain(steps, stepsOf(last)) ?? 0) : null;
  return (
    <div className="drop-steps">
      <ol>
        {steps.map((s, i) => (
          <li key={i} style={{ "--w": s.weight / most, "--row": i }}>
            {plainWeight(s.weight)} × {formatRepsValue(s.reps)}
          </li>
        ))}
      </ol>
      <p>
        <b>{formatWeight(lifted(steps))}</b> lifted
        {gain != null ? <span>{gain === 0 ? "same as last drop set" : `${Math.abs(gain)}% ${gain > 0 ? "better" : "under"} ${gain > 0 ? "than " : ""}last drop set`}</span> : null}
      </p>
    </div>
  );
}

/** The lighter steps of the set being logged, under its own weight and reps. */
export function DropRows({ rows, last, ready, onChange, onAdd, onRemove, onEnd }) {
  const lastDrops = realDrops(last?.drops);
  return (
    <div className="drop-rows">
      {rows.map((row, i) => {
        const field = (key, label, hint) => (
          <label className="session-set-field session-set-field--primary">
            <span className="session-set-field-label">{label}</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step={key === "weight" ? "0.01" : "1"}
              value={row[key]}
              data-drop-field={`${row.id}-${key}`}
              aria-label={`Drop ${i + 1}, ${label.toLowerCase()}`}
              placeholder={hint}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => onChange(row.id, { [key]: e.target.value })}
            />
          </label>
        );
        return (
          <div className="drop-row" key={row.id}>
            <span className="drop-row__name">Drop {i + 1}</span>
            {field("weight", "Weight", "")}
            {field("reps", "Reps", lastDrops[i] ? String(lastDrops[i].reps) : "")}
            <button type="button" className="drop-row__x" aria-label={`Remove drop ${i + 1}`} onMouseDown={(e) => e.preventDefault()} onClick={() => onRemove(row.id)}>
              <GlyphIcon name="close" size={18} />
            </button>
          </div>
        );
      })}
      <div className="drop-rows__foot">
        <button type="button" className="btn btn-secondary" disabled={!ready} onClick={onAdd}>
          + Add drop
        </button>
        <button type="button" className="btn" onClick={onEnd}>
          End drop set
        </button>
      </div>
    </div>
  );
}
