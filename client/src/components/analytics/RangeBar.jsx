import { useRef } from "react";
import { SlidingIndicator } from "../motion/SlidingIndicator.jsx";

/** How many weeks the numbers cover. */
export function RangeBar({ weeks, onWeeks }) {
  const host = useRef(null);
  return (
    <div className="rb">
      <div ref={host} className="rb__weeks mx-slide-host" role="group" aria-label="Weeks shown">
        <SlidingIndicator containerRef={host} activeKey={weeks} />
        {[2, 4, 8, 12].map((n) => (
          <button
            key={n}
            type="button"
            className={`rb__week${n === weeks ? " is-active" : ""}`}
            aria-pressed={n === weeks}
            aria-label={`${n} weeks`}
            onClick={() => onWeeks(n)}
          >
            {n}w
          </button>
        ))}
      </div>
    </div>
  );
}
