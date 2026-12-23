import { useState } from "react";
import { GEAR_KINDS } from "../../lib/gearKinds.js";
import { GearIcon } from "../analytics/GearIcon.jsx";

const LABEL = Object.fromEntries(GEAR_KINDS);
const LOAD = 135; // enough to show plates on everything

function Tile({ kind, label, on, onPick }) {
  return (
    <button type="button" className="gear-pick__tile" aria-pressed={on} onClick={onPick}>
      <GearIcon kind={kind} weight={LOAD} />
      <span>{label}</span>
    </button>
  );
}

/**
 * The gear an exercise is drawn with: one line that can be ignored. `value` is
 * the lifter's own pick, or null while the app picks (`auto`).
 */
export function GearPick({ value, auto, onChange }) {
  const [open, setOpen] = useState(false);
  const pick = (kind) => {
    onChange(kind);
    setOpen(false);
  };

  if (!open) {
    return (
      <button type="button" className="gear-pick__line" onClick={() => setOpen(true)}>
        <GearIcon kind={value ?? auto} weight={LOAD} />
        <span className="muted small">Gear: {LABEL[value ?? auto]}</span>
        <span className="add-exercise-library-sheet__match-action">Change</span>
      </button>
    );
  }
  return (
    <div className="gear-pick" role="group" aria-label="Gear">
      <Tile kind={auto} label="Auto" on={value == null} onPick={() => pick(null)} />
      {GEAR_KINDS.map(([kind, label]) => (
        <Tile key={kind} kind={kind} label={label} on={value === kind} onPick={() => pick(kind)} />
      ))}
    </div>
  );
}
