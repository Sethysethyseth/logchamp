import { formatRepsValue } from "../../../lib/repsDisplay.js";
import { plainWeight } from "../../../lib/weightDisplay.js";

/**
 * A lift's top set, week by week, as stairs you climb. Solid is lifted, dashed
 * is planned (also under a solid one, when the two differ). Tap a step to load it.
 */
export function Stairs({ rows, at, onPick, height = 150 }) {
  const all = rows.flatMap((r) => [r.top?.weight, r.plannedTop?.weight]).filter((v) => v != null).map(Number);
  if (!all.length) return null;
  const lo = Math.min(...all);
  const span = Math.max(...all) - lo || 1;
  const up = (w) => 28 + ((Number(w) - lo) / span) * (height - 28 - 30);
  return (
    <div className="st" role="group" aria-label="Top set by week" style={{ "--n": rows.length, "--h": `${height}px` }}>
      {rows.map((r, i) => {
        const on = r.top ?? r.plannedTop;
        const off = r.top && r.plannedTop && Number(r.top.weight) !== Number(r.plannedTop.weight);
        return (
          <button
            key={r.week}
            type="button"
            className={r.top ? "is-done" : on ? "is-plan" : ""}
            aria-pressed={r.week === at}
            aria-label={`Week ${r.week}, ${on ? `${r.top ? "lifted" : "planned"} ${plainWeight(on.weight)} for ${formatRepsValue(on.reps)}` : "nothing"}`}
            style={{ "--row": i }}
            onClick={() => onPick(r.week)}
          >
            <span className="st__col">
              {on ? (
                <span className="st__step" style={{ height: `${up(on.weight)}px` }}>
                  {on.reps != null ? <em>× {formatRepsValue(on.reps)}</em> : null}
                </span>
              ) : null}
              {off ? <i className="st__plan" style={{ bottom: `${up(r.plannedTop.weight)}px` }} /> : null}
              {on ? <b style={{ bottom: `${Math.max(up(on.weight), off ? up(r.plannedTop.weight) : 0) + 4}px` }}>{plainWeight(on.weight)}</b> : null}
            </span>
            W{r.week}
          </button>
        );
      })}
    </div>
  );
}
