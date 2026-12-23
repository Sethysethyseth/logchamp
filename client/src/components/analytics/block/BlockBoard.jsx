import { useState } from "react";
import { DAY_STATUS, boardRows, dayLine } from "../../../lib/blockView.js";
import { shortDate } from "./format.js";

/**
 * The block as a wall chart: a row per week, a cell per planned day. A trained
 * day fills up by how much of its plan was logged, a day still to come is a
 * dashed outline. Tap a day for its name, date and sets.
 */
export function BlockBoard({ summary }) {
  const rows = boardRows(summary);
  const [picked, setPicked] = useState(null);
  if (rows.length === 0 || rows.every((r) => r.days.length === 0)) return null;

  const columns = Math.max(...rows.map((r) => r.days.length));
  const days = rows.flatMap((r) => r.days);
  const shown =
    days.find((d) => `${d.week}:${d.day}` === picked) ??
    days.find((d) => d.status === "open" || d.status === "next") ??
    null;
  const line = shown ? dayLine(shown, shortDate) : null;

  return (
    <div className="ba-board" style={{ "--ba-days": columns }}>
      {rows.map((row, i) => (
        <div
          key={row.week}
          className={`ba-board__row${row.week === summary.run.currentWeek ? " is-now" : ""}`}
          style={{ "--row": i }}
        >
          <span className="ba-board__week">W{row.week}</span>
          <span className="ba-board__days">
            {row.days.map((day) => {
              const key = `${day.week}:${day.day}`;
              const say = dayLine(day, shortDate);
              const filled = day.status === "done" || day.status === "open";
              const part = day.plannedSets > 0 ? Math.min(1, day.loggedSets / day.plannedSets) : 1;
              return (
                <button
                  key={key}
                  type="button"
                  className={`ba-day ba-day--${day.status}${shown === day ? " is-shown" : ""}`}
                  aria-label={`${say.title}. ${say.text}`}
                  aria-pressed={shown === day}
                  onClick={() => setPicked(key)}
                >
                  {filled ? (
                    <span className="ba-day__fill" style={{ height: `${Math.max(12, part * 100)}%` }} />
                  ) : null}
                </button>
              );
            })}
          </span>
          <span className="ba-board__sets">
            {row.loggedSets}/{row.plannedSets}
          </span>
        </div>
      ))}
      <p className="ba-board__foot" aria-live="polite">
        {line ? (
          <>
            <strong>{line.title}</strong> {line.text}
          </>
        ) : (
          "Tap a day to see its sets."
        )}
      </p>
      <p className="ba-board__key" aria-hidden="true">
        {["done", "next", "upcoming", "skipped"]
          .filter((status) => days.some((d) => d.status === status))
          .map((status) => (
            <span key={status}>
              <i className={`ba-day ba-day--${status}`}>
                {status === "done" ? <span className="ba-day__fill" style={{ height: "100%" }} /> : null}
              </i>
              {DAY_STATUS[status]}
            </span>
          ))}
      </p>
    </div>
  );
}
