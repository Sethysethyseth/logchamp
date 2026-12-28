import { Link } from "react-router-dom";
import { sessionDisplayTitle } from "../../lib/sessionDisplay.js";
import { workoutDay } from "../../lib/workoutDay.js";

const keyOf = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** The last 7 days. The ones you trained are lit, and open that workout. */
export function WeekDays({ sessions }) {
  const by = new Map();
  for (const s of sessions ?? []) {
    const at = workoutDay(s);
    if (at == null) continue;
    const key = keyOf(new Date(at));
    by.set(key, [...(by.get(key) ?? []), s]);
  }
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + i));
  return (
    <div className="wd" aria-label="The last 7 days">
      {days.map((d, i) => {
        const done = by.get(keyOf(d));
        const inside = (
          <>
            <span>{i === 6 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" })}</span>
            <b>{d.getDate()}</b>
          </>
        );
        const style = { "--row": i };
        return done ? (
          <Link key={i} to={`/sessions/${done[0].id}`} className="wd__day is-done" style={style} aria-label={`${d.toLocaleDateString(undefined, { weekday: "long" })}: ${done.map(sessionDisplayTitle).join(", ")}`}>
            {inside}
          </Link>
        ) : (
          <span key={i} className="wd__day" style={style}>
            {inside}
          </span>
        );
      })}
    </div>
  );
}
