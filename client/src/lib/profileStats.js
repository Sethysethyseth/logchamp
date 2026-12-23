import { workoutDay } from "./workoutDay.js";

/* The day it was done, null when it is not finished. */
function dayOf(session) {
  const t = workoutDay(session);
  return t == null ? null : new Date(t);
}

function getMondayWeekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function weekStartKey(date) {
  const monday = getMondayWeekStart(date);
  const y = monday.getFullYear();
  const m = String(monday.getMonth() + 1).padStart(2, "0");
  const day = String(monday.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function countCompleted(sessions) {
  if (!Array.isArray(sessions)) return 0;
  return sessions.filter((s) => dayOf(s)).length;
}

export function countThisWeek(sessions, now = new Date()) {
  if (!Array.isArray(sessions)) return 0;
  const nowDate = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(nowDate.getTime())) return 0;

  const weekStart = getMondayWeekStart(nowDate);

  return sessions.filter((s) => {
    const completed = dayOf(s);
    if (!completed) return false;
    return completed >= weekStart && completed <= nowDate;
  }).length;
}

export function weekStreak(sessions, now = new Date()) {
  if (!Array.isArray(sessions) || sessions.length === 0) return 0;

  const nowDate = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(nowDate.getTime())) return 0;

  const weekKeys = new Set();
  for (const s of sessions) {
    const completed = dayOf(s);
    if (!completed) continue;
    weekKeys.add(weekStartKey(completed));
  }

  if (weekKeys.size === 0) return 0;

  let streak = 0;
  const cursor = getMondayWeekStart(nowDate);

  if (!weekKeys.has(weekStartKey(cursor))) {
    cursor.setDate(cursor.getDate() - 7);
  }

  while (weekKeys.has(weekStartKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return streak;
}

/** The most weeks in a row there have ever been, this one included. */
export function longestStreak(sessions) {
  const weeks = new Map();
  for (const s of Array.isArray(sessions) ? sessions : []) {
    const completed = dayOf(s);
    if (completed) weeks.set(weekStartKey(completed), getMondayWeekStart(completed));
  }
  let best = 0;
  for (const start of weeks.values()) {
    const day = new Date(start);
    day.setDate(day.getDate() - 7);
    if (weeks.has(weekStartKey(day))) continue; // not where a run begins
    let run = 0;
    for (day.setTime(start.getTime()); weeks.has(weekStartKey(day)); day.setDate(day.getDate() + 7)) run += 1;
    best = Math.max(best, run);
  }
  return best;
}
