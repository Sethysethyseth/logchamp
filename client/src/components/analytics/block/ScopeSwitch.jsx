import { useRef } from "react";
import { SlidingIndicator } from "../../motion/SlidingIndicator.jsx";

const OPTIONS = [
  { value: "regular", label: "Regular" },
  { value: "blocks", label: "Blocks" },
  { value: "all", label: "Everything" },
];

/**
 * Regular | Blocks | Everything. Always in the same place on Analytics once
 * you have trained a block, so any view is one tap from any other. Without a
 * block to open (its block was deleted) the middle one is left out.
 */
export function ScopeSwitch({ value, hasBlocks, onChange }) {
  const hostRef = useRef(null);
  const options = hasBlocks ? OPTIONS : OPTIONS.filter((o) => o.value !== "blocks");
  return (
    <div
      ref={hostRef}
      className="analytics-view-tabs ba-scope mx-slide-host"
      style={{ "--ba-scopes": options.length }}
      role="group"
      aria-label="Which workouts to show"
    >
      <SlidingIndicator containerRef={hostRef} activeKey={`${value}-${options.length}`} />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`analytics-view-tab ba-scope__tab ba-scope__tab--${o.value}${value === o.value ? " is-active" : ""}`}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** What this view leaves out or takes in, with the other view one tap away. */
export function ScopeNote({ scope, blockWorkouts, onChange }) {
  if (!blockWorkouts) return null;
  const n = `${blockWorkouts} block ${blockWorkouts === 1 ? "workout" : "workouts"}`;
  const out = scope === "regular";
  return (
    <p className="muted small ba-scope-note">
      {out ? `${n} not counted here.` : `Counting ${n} too.`}{" "}
      <button type="button" className="ba-link" onClick={() => onChange(out ? "all" : "regular")}>
        {out ? "Count everything" : "Leave them out"}
      </button>
    </p>
  );
}
