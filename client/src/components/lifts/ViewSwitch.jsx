import { useRef } from "react";
import { usePinnedTabs } from "../../lib/pinnedTabs.js";
import { SlidingIndicator } from "../motion/SlidingIndicator.jsx";

/** The big switch at the top of a tab. `views`: [[id, label]]. */
export function ViewSwitch({ views, view, onView, label }) {
  const host = useRef(null);
  return (
    <div ref={host} className="an-switch mx-slide-host" role="group" aria-label={label} style={{ "--n": views.length }}>
      <SlidingIndicator containerRef={host} activeKey={view} />
      {views.map(([id, name]) => (
        <button key={id} type="button" className={id === view ? "is-active" : ""} aria-pressed={id === view} onClick={() => onView(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** The page's own copy: it follows you down the page (lib/pinnedTabs.js). */
export function PinnedViewSwitch(props) {
  const ref = useRef(null);
  usePinnedTabs(ref);
  return (
    <div ref={ref} className="analytics-tabs" data-pinned-tabs="">
      <ViewSwitch {...props} />
    </div>
  );
}
