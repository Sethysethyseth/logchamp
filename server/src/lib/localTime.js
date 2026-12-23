/** Calendar days in the user's own time zone. Pure; no date library needed. */

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

const formatters = new Map();
function partsIn(timeZone) {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

function isTimeZone(name) {
  if (typeof name !== "string" || !name || name.length > 64) return false;
  try {
    partsIn(name);
    return true;
  } catch {
    return false;
  }
}

/** The wall clock in `timeZone` at an instant, written as if it were UTC. */
function wallMs(ms, timeZone) {
  const p = {};
  for (const { type, value } of partsIn(timeZone).formatToParts(new Date(ms))) p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** "YYYY-MM-DD" in `timeZone`. */
function localDay(date, timeZone) {
  return new Date(wallMs(new Date(date).getTime(), timeZone)).toISOString().slice(0, 10);
}

/** The instant a wall clock time happens. A time the clocks skip lands just after the jump. */
function wallToInstant(wall, timeZone) {
  const tries = [wall - 24 * 3600e3, wall + 24 * 3600e3].map((near) => wall - (wallMs(near, timeZone) - near));
  const hit = tries.find((t) => wallMs(t, timeZone) === wall);
  return new Date(hit ?? Math.max(...tries));
}

function wallFrom(match) {
  const [, y, mo, d, h = "00", mi = "00", s = "00"] = match;
  const wall = Date.UTC(+y, mo - 1, +d, +h, +mi, +s);
  // Date.UTC rolls Feb 31 over to March; that is a typo, not a date.
  const same = new Date(wall).toISOString().slice(0, 19) === `${y}-${mo}-${d}T${h}:${mi}:${s}`;
  return same ? wall : null;
}

/**
 * A date the way a person means it: "2026-12-22" is that whole day where they
 * live, and a time without an offset is their own clock. Anything with an
 * offset or Z is already exact. Null when it is not a date.
 */
function parseInZone(text, timeZone, { endOfDay = false } = {}) {
  const day = DAY_RE.exec(text);
  if (day) {
    const wall = wallFrom(day);
    if (wall == null) return null;
    if (!endOfDay) return wallToInstant(wall, timeZone);
    return new Date(wallToInstant(wall + 24 * 3600e3, timeZone).getTime() - 1);
  }
  const local = LOCAL_RE.exec(text);
  if (local) {
    const wall = wallFrom(local);
    return wall == null ? null : wallToInstant(wall, timeZone);
  }
  const exact = new Date(text);
  return Number.isNaN(exact.getTime()) ? null : exact;
}

module.exports = { isTimeZone, localDay, parseInZone };
