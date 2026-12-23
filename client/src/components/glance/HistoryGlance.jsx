import { Link } from "react-router-dom";
import { captureFlip } from "../motion/useFlip.js";
import { sessionLifts } from "../../lib/glanceFacts.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatWeight } from "../../lib/weightDisplay.js";

const bare = (weight, unit) => formatWeight(weight, unit).replace(/ (lbs|kg)$/, "");

/** The last seven days as squares, the workouts in them, and the weeks in a row. */
export function WeekLine({ week, streak, travel }) {
  const at = (id) => (travel ? { "data-g": id } : { "data-f": id });
  return (
    <>
      <span className="week-line__days" aria-hidden="true" {...at("days")}>
        {week.days.map((on, i) => (
          <i key={i} className={on ? "is-on" : ""} />
        ))}
      </span>
      <span {...at("week")}>
        <b>{week.workouts}</b>
        <span className="week-line__word"> {week.workouts === 1 ? "workout" : "workouts"}</span> in 7 days
      </span>
      {streak >= 1 ? (
        <span className="week-line__streak" {...at("streak")}>
          <b>{streak}</b> week streak
        </span>
      ) : null}
    </>
  );
}

function liftLine(lift, unit) {
  if (lift.weight == null) return lift.reps == null ? `${lift.sets} sets` : `${lift.sets} × ${formatRepsValue(lift.reps)}`;
  const load = bare(lift.weight, unit);
  if (lift.reps == null) return `${lift.sets} at ${load}`;
  return lift.even
    ? `${lift.sets} × ${formatRepsValue(lift.reps)} at ${load}`
    : `${lift.sets} sets, top ${load} × ${formatRepsValue(lift.reps)}`;
}

/**
 * Under the arena on History: the week, and what you did last time.
 * `row` is the newest finished workout as its row in the list shows it.
 */
export function HistoryGlance({ week, streak, row, session, unit, linkRef }) {
  const lifts = sessionLifts(session);
  return (
    <>
      <p className="glance__line week-line">
        <WeekLine week={week} streak={streak} travel />
      </p>
      <Link
        ref={linkRef}
        data-id={session.id}
        className="glance__box"
        to={`/sessions/${session.id}`}
        state={{ mxRow: row.state }}
        onClick={(e) => captureFlip(String(session.id), { head: e.currentTarget })}
      >
        <i className="glance__edge" data-x="" aria-hidden="true" />
        <span className="glance__row">
          <span className="history-row__date" data-g="date" aria-hidden="true">
            <span className="history-row__weekday">{row.weekday}</span>
            <span className="history-row__day">{row.day}</span>
          </span>
          <span className="glance__main">
            <span className="glance__title" data-g="title">
              {row.title}
            </span>
            <span className="glance__note" data-x="">
              {row.meta}
            </span>
          </span>
          <span className="glance__facts">
            <b data-g="load">{row.top ?? "—"}</b>
            <span data-g="volume">{row.volume ?? "—"}</span>
          </span>
        </span>
        {lifts.length ? (
          <span className="glance__lifts" data-x="">
            {lifts.slice(0, 3).map((lift, i) => (
              <span key={lift.name} className={i === 2 ? "glance__opt" : undefined}>
                <span>{lift.name}</span>
                <b>{liftLine(lift, unit)}</b>
              </span>
            ))}
            {lifts.length > 3 ? <span className="glance__note glance__opt2">and {lifts.length - 3} more</span> : null}
          </span>
        ) : null}
      </Link>
    </>
  );
}
