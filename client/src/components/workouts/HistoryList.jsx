import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { glanceShown } from "../../lib/glance.js";
import { dateParts, rowFacts } from "../../lib/historyRow.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import {
  compareSessionsByRecentActivity,
  sessionActivityTimestamp,
  sessionDisplayTitle,
} from "../../lib/sessionDisplay.js";
import {
  formatTonnage,
  sessionDurationLabel,
  sessionTonnage,
  sessionTopSet,
} from "../../lib/sessionFacts.js";
import { formatWeight } from "../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { GearIcon } from "../analytics/GearIcon.jsx";
import { captureFlip, peekFlip, playCapturedSurface } from "../motion/useFlip.js";

function monthKey(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Undated";
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

const FIRST = 8;

/**
 * Every workout, newest first, by month. Back from one, it shrinks into its row
 * here, or into `glanceRef` when only the glance is on screen.
 */
export function HistoryList({ sessions, glanceRef }) {
  const [all, setAll] = useState(false);
  const unit = loadWeightUnit();
  /* Back's capture is written by the detail page's unmount, which runs
     before this layout effect. The row is already on screen when the list
     was cached, so the shrink starts in the same commit as the route fade. */
  const rowEls = useRef(new Map());
  useLayoutEffect(() => {
    const key = peekFlip();
    if (key == null) return;
    // Under the open arena only the last workout is on screen, as its glance.
    const el = (glanceShown() && glanceRef.current?.dataset.id === String(key) && glanceRef.current) || rowEls.current.get(String(key));
    if (!el) return;
    if (!sessions.some((s) => String(s.id) === String(key) && s.completedAt)) return;
    playCapturedSurface(key, el);
  }, [sessions, glanceRef]);

  const groups = useMemo(() => {
    const list = [...sessions];
    list.sort(compareSessionsByRecentActivity);
    const out = [];
    let shown = 0;
    for (const s of list) {
      const key = monthKey(sessionActivityTimestamp(s));
      const last = out[out.length - 1];
      const show = all || shown < FIRST;
      if (show) shown += 1;
      if (last && last.key === key) {
        last.count += 1;
        if (show) last.items.push(s);
      } else if (show) out.push({ key, items: [s], count: 1 });
      else break;
    }
    return out;
  }, [sessions, all]);

  return (
    <>
      {groups.map((group) => (
        <section key={group.key} className="history-group" aria-label={group.key}>
          <h2 className="history-group__label">
            <span>{group.key}</span>
            <span className="history-group__count">
              {group.count} {group.count === 1 ? "workout" : "workouts"}
            </span>
          </h2>
          <div className="card history-list">
            {group.items.map((s) => {
              const title = sessionDisplayTitle(s);
              const live = !s.completedAt;
              const sets = s._count?.sets ?? null;
              const exercises = s._count?.sessionExercises ?? null;
              const when = dateParts(sessionActivityTimestamp(s));
              const duration = live ? null : sessionDurationLabel(s);
              const tonnage = formatTonnage(sessionTonnage(s), unit);
              const top = sessionTopSet(s);
              return (
                <Link
                  key={s.id}
                  to={`/sessions/${s.id}`}
                  ref={
                    live
                      ? undefined
                      : (node) => {
                          const id = String(s.id);
                          if (node) rowEls.current.set(id, node);
                          else rowEls.current.delete(id);
                        }
                  }
                  state={
                    live
                      ? undefined
                      : { mxRow: rowFacts(s, unit).state }
                  }
                  className={`history-row${live ? " history-row--live" : ""}`}
                  onClick={(e) => {
                    if (live) return;
                    captureFlip(String(s.id), { head: e.currentTarget });
                  }}
                >
                  <span className="history-row__date" aria-hidden="true">
                    <span className="history-row__weekday">{when.weekday}</span>
                    <span className="history-row__day">{when.day}</span>
                  </span>
                  <span className="history-row__main">
                    <span className="history-row__title">
                      {title}
                    </span>
                    <span className="history-row__meta muted small">
                      {when.time}
                      {exercises != null ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          {exercises} {exercises === 1 ? "exercise" : "exercises"}
                        </>
                      ) : null}
                      {sets != null ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          {sets} {sets === 1 ? "set" : "sets"}
                        </>
                      ) : null}
                      {s.workoutTemplate ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          from {s.workoutTemplate.name}
                        </>
                      ) : null}
                    </span>
                  </span>
                  {live ? (
                    <span className="history-row__status history-row__status--live">In progress</span>
                  ) : (
                    <span className="history-row__load">
                      {top?.name ? <GearIcon name={top.name} weight={top.weight} /> : null}
                      <span className="history-row__facts" aria-label="Workout totals">
                        <span className="history-row__fact">
                          <span className="history-row__fact-value">
                            {top ? (
                              <>
                                {formatWeight(top.weight, unit)}
                                {top.reps != null ? ` × ${formatRepsValue(top.reps)}` : ""}
                              </>
                            ) : (
                              "—"
                            )}
                          </span>
                          <span className="history-row__fact-label">top set</span>
                        </span>
                        <span className="history-row__fact">
                          <span className="history-row__fact-value">
                            {tonnage || "—"}
                          </span>
                          <span className="history-row__fact-label">volume</span>
                        </span>
                        <span className="history-row__fact history-row__fact--duration">
                          <span className="history-row__fact-value">{duration || "—"}</span>
                          <span className="history-row__fact-label">time</span>
                        </span>
                      </span>
                    </span>
                  )}
                  <span className="history-row__chevron" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {!all && sessions.length > FIRST ? (
        <button type="button" className="li-more" onClick={() => setAll(true)}>
          All {sessions.length} workouts
        </button>
      ) : null}
    </>
  );
}
