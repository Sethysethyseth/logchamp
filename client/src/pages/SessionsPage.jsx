import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { captureFlip, peekFlip, playCapturedSurface } from "../components/motion/useFlip.js";
import { historyOwner, peekHistorySessions, putHistorySessions } from "../lib/historySessionCache.js";
import * as sessionApi from "../api/sessionApi.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { LoadingState } from "../components/LoadingState.jsx";
import { GearIcon } from "../components/analytics/GearIcon.jsx";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { HistoryGlance, WeekLine } from "../components/glance/HistoryGlance.jsx";
import { glanceShown } from "../lib/glance.js";
import { lastSevenDays } from "../lib/glanceFacts.js";
import { weekStreak } from "../lib/profileStats.js";
import { formatRepsValue } from "../lib/repsDisplay.js";
import {
  compareSessionsByRecentActivity,
  sessionActivityTimestamp,
  sessionDisplayTitle,
} from "../lib/sessionDisplay.js";
import {
  formatTonnage,
  sessionDurationLabel,
  sessionTonnage,
  sessionTopSet,
} from "../lib/sessionFacts.js";
import { formatWeight } from "../lib/weightDisplay.js";
import { loadWeightUnit } from "../lib/weightUnitPref.js";
import "../styles/arena-pages.css";

function dateParts(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { day: "—", weekday: "", time: "" };
  return {
    day: String(d.getDate()),
    weekday: d.toLocaleDateString(undefined, { weekday: "short" }),
    time: d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }),
  };
}

function monthKey(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Undated";
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

/* What a finished workout's row says; its page grows out of the same words (mxRow). */
function rowFacts(s, unit) {
  const when = dateParts(sessionActivityTimestamp(s));
  const top = sessionTopSet(s);
  const exercises = s._count?.sessionExercises;
  const sets = s._count?.sets;
  const facts = {
    title: sessionDisplayTitle(s),
    weekday: when.weekday,
    day: when.day,
    top: top ? `${formatWeight(top.weight, unit)}${top.reps != null ? ` × ${formatRepsValue(top.reps)}` : ""}` : null,
    volume: formatTonnage(sessionTonnage(s), unit),
    meta: [
      exercises != null ? `${exercises} ${exercises === 1 ? "exercise" : "exercises"}` : null,
      sets != null ? `${sets} ${sets === 1 ? "set" : "sets"}` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  };
  return {
    ...facts,
    state: {
      id: s.id,
      title: facts.title,
      when: `${when.weekday} ${when.day}`.trim(),
      time: when.time,
      top: facts.top,
      volume: facts.volume || null,
    },
  };
}

export function SessionsPage() {
  const cached = peekHistorySessions();
  const [sessions, setSessions] = useState(cached || []);
  const [loading, setLoading] = useState(!cached);
  const [loadedOnce, setLoadedOnce] = useState(Boolean(cached));
  const [error, setError] = useState(null);
  const unit = loadWeightUnit();
  /* Back's capture is written by the detail page's unmount, which runs
     before this layout effect. The row is already on screen when the list
     was cached, so the shrink starts in the same commit as the route fade. */
  const rowEls = useRef(new Map());
  const glanceEl = useRef(null);
  useLayoutEffect(() => {
    if (!loadedOnce) return;
    const key = peekFlip();
    if (key == null) return;
    // Under the open arena only the last workout is on screen, as its glance.
    const el = (glanceShown() && glanceEl.current?.dataset.id === String(key) && glanceEl.current) || rowEls.current.get(String(key));
    if (!el) return;
    if (!sessions.some((s) => String(s.id) === String(key) && s.completedAt)) return;
    playCapturedSurface(key, el);
  }, [loadedOnce, sessions]);

  async function load() {
    setLoading(true);
    setError(null);
    const owner = historyOwner();
    try {
      const data = await sessionApi.getMySessions();
      const list = data.sessions || [];
      putHistorySessions(list, owner);
      setSessions(list);
      setLoadedOnce(true);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  /* Newest activity first, grouped by month so a long history scans by
     eye instead of by scrolling. */
  const groups = useMemo(() => {
    const list = Array.isArray(sessions) ? [...sessions] : [];
    list.sort(compareSessionsByRecentActivity);
    const out = [];
    for (const s of list) {
      const key = monthKey(sessionActivityTimestamp(s));
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(s);
      else out.push({ key, items: [s] });
    }
    return out;
  }, [sessions]);

  const completedCount = sessions.filter((s) => s?.completedAt).length;
  const totalSets = sessions.reduce((sum, s) => sum + (s?._count?.sets ?? 0), 0);
  const week = useMemo(() => lastSevenDays(sessions), [sessions]);
  const streak = useMemo(() => weekStreak(sessions), [sessions]);
  const newest = useMemo(
    () => groups.flatMap((group) => group.items).find((s) => s.completedAt) ?? null,
    [groups]
  );

  return (
    <GlancePage
      className="stack sessions-page"
      label="History at a glance"
      loading={loading && sessions.length === 0}
      glance={
        newest && !error ? (
          <HistoryGlance
            week={week}
            streak={streak}
            session={newest}
            row={rowFacts(newest, unit)}
            unit={unit}
            linkRef={glanceEl}
          />
        ) : null
      }
    >
      <div className="row page-head">
        <div>
          <h1 className="page-title">History</h1>
          <p className="muted sessions-intro" aria-live="polite">
            {!loadedOnce
                ? " "
                : completedCount === 0
                  ? "Nothing finished yet."
                  : `${completedCount} finished ${completedCount === 1 ? "workout" : "workouts"} · ${totalSets} sets logged`}
          </p>
        </div>
        <button className="btn btn-secondary btn--toolbar" type="button" onClick={load} disabled={loading}>
          Refresh
        </button>
      </div>

      <ErrorMessage error={error} />
      {loading && sessions.length === 0 ? (
        <LoadingState tone="skeleton" variant="history" rows={5} slowLabel="Taking longer than usual…" />
      ) : null}

      {!loading && sessions.length === 0 ? (
        <div className="card stack">
          <p className="muted" style={{ margin: 0 }}>
            Nothing yet. Open <Link to="/">Workout</Link> to start, or pick a saved program.
          </p>
        </div>
      ) : null}

      {completedCount > 0 ? (
        <section className="card history-week week-line" aria-label="Your last seven days">
          <WeekLine week={week} streak={streak} />
        </section>
      ) : null}

      {groups.map((group) => (
        <section key={group.key} className="history-group" aria-label={group.key}>
          <h2 className="history-group__label">
            <span>{group.key}</span>
            <span className="history-group__count">
              {group.items.length} {group.items.length === 1 ? "workout" : "workouts"}
            </span>
          </h2>
          <div className="card history-list">
            {group.items.map((s) => {
              const title = sessionDisplayTitle(s);
              const live = !s.completedAt;
              const travels = s === newest; // out of the glance, into this row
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
                  <span className="history-row__date" data-f={travels ? "date" : undefined} aria-hidden="true">
                    <span className="history-row__weekday">{when.weekday}</span>
                    <span className="history-row__day">{when.day}</span>
                  </span>
                  <span className="history-row__main">
                    <span className="history-row__title" data-f={travels ? "title" : undefined}>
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
                          <span className="history-row__fact-value" data-f={travels ? "load" : undefined}>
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
                          <span className="history-row__fact-value" data-f={travels ? "volume" : undefined}>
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
    </GlancePage>
  );
}
