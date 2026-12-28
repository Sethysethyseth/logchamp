import { Link } from "react-router-dom";
import { plainSet } from "../../../lib/blockFormat.js";
import { GearIcon } from "../../analytics/GearIcon.jsx";

/** Every day of the block, a column a week; the next one waits. */
function Cells({ weeks, next }) {
  const days = weeks.flatMap((w) => w.days ?? []);
  return (
    <div
      className="bl-cells"
      role="img"
      aria-label={`${days.filter((d) => d.status === "done").length} of ${days.length} days done`}
      style={{ "--weeks": weeks.length }}
    >
      {weeks.map((w, i) => (
        <span key={w.order} style={{ "--row": i }}>
          {(w.days ?? []).map((d) => (
            <i
              key={d.order}
              className={d.status === "done" ? "is-done" : w.order === next?.weekOrder && d.order === next?.workoutOrder ? "is-next" : ""}
            />
          ))}
        </span>
      ))}
    </div>
  );
}

/** The day that is up, and the sets to beat on it. `setUp` stands a lift in the room; `onGo` starts the day. */
export function NextDay({ up, targets, setUp, onSetUp, go, busy, onGo }) {
  return (
    <section className="card bl-now">
      <p className="muted">
        {[up.name, up.where].filter(Boolean).join(", ")}
      </p>
      <h2>{up.done ? "Every day is done" : up.day ?? "Nothing up next"}</h2>
      <Cells weeks={up.weeks} next={up.next} />
      {up.next && targets.length ? (
        <div className="bl-beat">
          <p className="bl-beat__head" aria-hidden="true">
            <span>Beat last time</span>
            <span>last</span>
            <span>go for</span>
          </p>
          {targets.map((t, i) => (
            <button
              key={t.name}
              type="button"
              aria-pressed={setUp === t.name}
              aria-label={`${t.name}: last time ${plainSet(t.last)}, go for ${plainSet(t.next)}. Set it up in the room`}
              style={{ "--row": i }}
              onClick={() => onSetUp(t.name)}
            >
              <GearIcon name={t.name} weight={t.next.weight} />
              <span>{t.name}</span>
              <span>{plainSet(t.last)}</span>
              <b>{plainSet(t.next)}</b>
            </button>
          ))}
        </div>
      ) : null}
      {up.next ? (
        <button type="button" className="btn bl-start" disabled={busy} onClick={onGo}>
          {go}
        </button>
      ) : null}
      {up.done ? (
        <Link className="btn bl-start" to="/blocks?view=progress">
          See how it went
        </Link>
      ) : null}
      <Link className="bl-whole" to="/blocks/current">
        See the whole plan
        <i className="wk-chev" aria-hidden="true" />
      </Link>
    </section>
  );
}
