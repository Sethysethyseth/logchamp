/**
 * Arena view: what the boards say, from data a page already holds. Pure -
 * no DOM, no React, no fetch. Weights carry an injected unit label; the
 * arena passes the pages' own.
 *
 * Lines come back ready for the LED font (A-Z 0-9 : + - . and spaces).
 */

import { ledFit } from "./arenaSheet.js";
import { daysBefore, workoutDay } from "./workoutDay.js";

const BLOCK_WEEKS = 8;

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const list = (value) => (Array.isArray(value) ? value : []);

/** Home's week, one face at a time: sets, workouts, then records. Top set and Top gain live on Analytics only (Seth, Dec 21). */
export function weekFaces({ sets = 0, workouts = 0, summary = null } = {}) {
  const faces = [
    ["7 DAYS", count(sets, "SET", "SETS")],
    ["WORKOUTS", String(workouts)], // "3 WORKOUTS" on one line is wider than the board
  ];
  if (!summary) return faces;
  const records = list(summary.prs).length;
  if (records > 0) faces.push(["RECORDS", String(records)]);
  return faces;
}

/** A hall's hung board, `[line1, line2]`: History, Library or Profile. Library with a block shows its weeks under line 1.
 * Not `known` yet (loading, or it failed): the place's name, never a count of nothing. */
export function hallLines(place, { workouts = 0, block = null, streak = 0, known = true } = {}) {
  if (!known) return [place.toUpperCase(), "--"];
  if (place === "library") return block ? [block.label, ""] : ["NO BLOCK", "RUNNING"];
  if (place === "profile") return ["WORKOUTS", String(workouts)];
  if (streak >= 1) return ["STREAK", count(streak, "WEEK", "WEEKS")]; // the stands under it have a row per week
  return [String(workouts), workouts === 1 ? "WORKOUT" : "WORKOUTS"];
}

/**
 * The rack's program board. `cells[w][d]`: 2 done, 1 the next day (first
 * not-done day of the current week), 0 otherwise. At most 8 weeks shown.
 */
export function blockBoard(block) {
  const progress = block?.progress;
  const weeks = list(progress?.weeks);
  if (!progress || weeks.length === 0) return null;
  const current = progress.currentWeekOrder;
  const currentIndex = Math.max(0, weeks.findIndex((w) => w.order === current));
  let done = 0;
  let total = 0;
  const all = weeks.map((week, w) => {
    const days = list(week?.days);
    const next = w === currentIndex ? days.findIndex((d) => d?.status !== "done") : -1;
    return days.map((day, d) => {
      total += 1;
      if (day?.status === "done") {
        done += 1;
        return 2;
      }
      return d === next ? 1 : 0;
    });
  });
  const start = Math.max(0, Math.min(currentIndex - 3, weeks.length - BLOCK_WEEKS));
  return {
    label: `BLOCK W${current ?? weeks[currentIndex].order}`,
    done,
    total,
    cells: all.slice(start, start + BLOCK_WEEKS),
  };
}

/**
 * The selected workout's seat: its index among completed sessions, oldest
 * first. A missing or unfinished selection is the newest seat; -1 with none.
 */
export function seatIndex(sessions, selectedId) {
  const done = list(sessions)
    .filter((session) => workoutDay(session) != null)
    .sort((a, b) => workoutDay(a) - workoutDay(b));
  if (!done.length) return -1;
  const i = selectedId == null ? -1 : done.findIndex((session) => String(session?.id) === String(selectedId));
  return i >= 0 ? i : done.length - 1;
}

/** How many weeks the home crowd shows (room/halls.js draws one row of the stands each). */
export const STAND_WEEKS = 11;

/**
 * Where a workout's fan sits in the stands: `week` its row (0 oldest,
 * STAND_WEEKS - 1 the last seven days, rolling back from `midnight`), `day`
 * its section (6 = today's weekday), `nth` its place among that day's
 * workouts. The selected workout, else the newest. Null when there is none,
 * or it is older than the stands.
 */
export function seatSpot(sessions, selectedId, midnight) {
  const done = list(sessions)
    .filter((session) => workoutDay(session) != null)
    .sort((a, b) => workoutDay(a) - workoutDay(b));
  if (!done.length) return null;
  const daysAgo = (session) => daysBefore(midnight, workoutDay(session));
  const pick =
    (selectedId == null ? null : done.find((session) => String(session?.id) === String(selectedId))) ||
    done[done.length - 1];
  const ago = daysAgo(pick);
  if (ago < 0 || ago >= STAND_WEEKS * 7) return null;
  const nth = done.filter((session) => daysAgo(session) === ago && workoutDay(session) < workoutDay(pick)).length;
  return { week: STAND_WEEKS - 1 - Math.floor(ago / 7), day: 6 - (ago % 7), nth };
}

/** Profile's milestones: first workout (the crown on your shelf), 100, 1000 (the two banners). */
export function banners(workouts) {
  const w = Number(workouts) || 0;
  return [
    { label: "", earned: w >= 1 },
    { label: "100", earned: w >= 100 },
    { label: "1K", earned: w >= 1000 },
  ];
}

/** `m:ss` from a whole number of seconds. */
export function mmss(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * ONE face for the room board and the strip. First match wins: resting,
 * saved, cheer, logging, then the seat (Home or Analytics). Pure.
 *
 * @param {{
 *   rest?: { leftSec: number, durationSec: number } | null,
 *   saved?: { name?: string } | null,
 *   cheer?: boolean,
 *   logging?: { name?: string, elapsedSec: number, setsDone: number, block?: { done: number, total: number } | null } | null,
 *   place?: string,
 *   week?: [string, string] | null,
 *   analytics?: [string, string] | null,
 * }} input
 */
export function boardFace(input = {}) {
  const rest = input.rest;
  if (rest && rest.leftSec > 0 && rest.durationSec > 0) {
    return {
      rest: mmss(rest.leftSec),
      bar: Math.max(0, Math.min(1, rest.leftSec / rest.durationSec)),
    };
  }
  if (input.saved) {
    return { l1: "SAVED", l2: ledFit(input.saved.name, 9) || "WORKOUT" };
  }
  if (input.cheer) return { l1: "LOG", l2: "CHAMP" };
  const log = input.logging;
  if (log) {
    const l1 = ledFit(log.name, 15) || "WORKOUT";
    const clock = mmss(log.elapsedSec);
    const l2 = log.block
      ? `${clock} \u00b7 ${log.block.done} OF ${log.block.total}`
      : `${clock} \u00b7 SET ${(Number(log.setsDone) || 0) + 1}`;
    return { l1, l2, wide: true };
  }
  const place = input.place || "home";
  if (place === "analytics" && input.analytics) {
    return { l1: input.analytics[0], l2: input.analytics[1] };
  }
  if (input.week) return { l1: input.week[0], l2: input.week[1] };
  return { l1: "7 DAYS", l2: "0 SETS" };
}

/**
 * The rail's one line. First match wins: resting, saved, logging. With
 * nothing to report the rail is just the balcony, no lettering. Pure.
 *
 * @param {{
 *   rest?: { leftSec: number } | null,
 *   saved?: { name?: string } | null,
 *   place?: string,
 * }} input
 */
export function railFace(input = {}) {
  const rest = input.rest;
  if (rest && rest.leftSec > 0) {
    return {
      line: `REST ${mmss(rest.leftSec)}`,
      bar: rest.durationSec > 0 ? Math.max(0, Math.min(1, rest.leftSec / rest.durationSec)) : 0,
    };
  }
  if (input.saved) {
    return { line: ledFit(`SAVED ${input.saved.name || ""}`, 22) || "SAVED" };
  }
  /* The live logger under the rail (rest timer off): the rail is its only clock. */
  if (input.logging) {
    const log = input.logging;
    const clock = mmss(log.elapsedSec);
    return {
      line: log.block
        ? `${clock} \u00b7 ${log.block.done} OF ${log.block.total}`
        : `${clock} \u00b7 SET ${(Number(log.setsDone) || 0) + 1}`,
    };
  }
  return { line: "" };
}
