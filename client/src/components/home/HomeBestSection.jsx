import { useEffect, useRef } from "react";
import { useGear } from "../../lib/customGear.js";
import { newBest } from "../../lib/newBest.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatEstimate, formatWeight } from "../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { createShow } from "../arena/gearShow.js";
import { HomeSectionCard } from "./HomeSectionCard.jsx";
import "../../styles/home-best.css";

const dayLabel = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

/** "New best": the last 7 days' newest record, its gear on the arena floor. Off unless switched on in Edit Home. */
export function HomeBestSection({ report }) {
  const best = report.status === "ready" ? newBest(report.current?.prs) : null;
  const canvasRef = useRef(null);
  const unit = loadWeightUnit();
  const name = best?.name;
  const weight = best?.weight;
  const kind = useGear(name);
  useEffect(() => {
    if (!name) return undefined;
    return createShow(canvasRef.current, { kind, weight, unit: unit === "kg" ? "kg" : "lb" }).destroy;
  }, [name, kind, weight, unit]);
  if (!best) return null;

  return (
    <HomeSectionCard id="best" title="New best" aside={dayLabel(best.at)}>
      <canvas
        ref={canvasRef}
        className="home-best__show"
        role="img"
        aria-label={`${best.name}, ${formatWeight(best.weight)} on the arena floor`}
        data-no-tab-swipe=""
      />
      <div className="home-best__body">
        <p className="home-best__set">
          <span className="home-best__big">
            {formatWeight(best.weight)}
            {best.reps == null ? "" : ` × ${formatRepsValue(best.reps)}`}
          </span>
          {best.e1rm == null ? null : <span className="muted small">e1RM {formatEstimate(best.e1rm)}</span>}
        </p>
        <p className="home-best__note muted small">
          {best.name}
          {best.more > 0 ? `. ${best.more} more ${best.more === 1 ? "record" : "records"} in the last 7 days` : ""}
        </p>
      </div>
    </HomeSectionCard>
  );
}
