/**
 * The slop meter: a rating per page, 1 (straight slop) to 10 (wicked), from
 * the sunshine in the corner (SlopSun.jsx). One person's scores travel as one ordinary feedback
 * row in category "Slop", so the message is both readable as it stands and
 * exact enough to read back:
 *
 *   Rating 2026-12-arena-floor
 *   home: 3/10
 *   analytics: 7/10
 *   Note: the forecast is cool
 *
 * Rows that start "Slop check" are staging tests from when 10 was the slop
 * end; they are left out of the averages.
 *
 * No imports: server/test/lib/slopCheck.test.js runs this file as it is.
 */
export const SLOP_CATEGORY = "Slop";
export const SLOP_MAX = 10;
export const SLOP_NOTE_MAX = 2000;

const HEAD = "Rating ";
const NOTE = "Note: ";

const SCORE_LINE = new RegExp(`^([\\w-]+): (\\d+)/${SLOP_MAX}$`);

const isScore = (n) => Number.isInteger(n) && n >= 1 && n <= SLOP_MAX;

/** Null when there is nothing worth sending. `scores` is { stopId: 1..10 }. */
export function buildSlopMessage(releaseId, scores, note = "") {
  const lines = Object.entries(scores || {})
    .filter(([, n]) => isScore(n))
    .map(([id, n]) => `${id}: ${n}/${SLOP_MAX}`);
  const said = String(note || "").trim().slice(0, SLOP_NOTE_MAX);
  if (lines.length === 0 && !said) return null;
  return [HEAD + releaseId, ...lines, ...(said ? [NOTE + said] : [])].join("\n");
}

/** Null when the message is not a slop check. */
export function parseSlopMessage(message) {
  const lines = String(message || "").split("\n");
  if (!lines[0].startsWith(HEAD)) return null;
  const releaseId = lines[0].slice(HEAD.length).trim();
  const scores = {};
  let note = "";
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].startsWith(NOTE)) {
      // The note is last and may run over several lines, scores and all.
      note = lines.slice(i).join("\n").slice(NOTE.length);
      break;
    }
    const m = SCORE_LINE.exec(lines[i]);
    if (m && isScore(Number(m[2]))) scores[m[1]] = Number(m[2]);
  }
  return { releaseId, scores, note };
}

/** Mean to one decimal, or null with no scores. */
export function averageSlop(numbers) {
  const list = numbers.filter(isScore);
  if (list.length === 0) return null;
  return Math.round((list.reduce((a, b) => a + b, 0) / list.length) * 10) / 10;
}

/**
 * Feedback rows (newest first) to one entry per release, newest release
 * first: `{ releaseId, people, average, stops: [{ id, average, count }] }`,
 * sloppiest stop first. Rating a page twice counts once: a person's newest
 * score for a stop is the one that stands.
 */
export function summarizeSlop(rows) {
  const releases = new Map();
  for (const row of rows || []) {
    if (row?.category !== SLOP_CATEGORY) continue;
    const parsed = parseSlopMessage(row.message);
    if (!parsed) continue;
    if (!releases.has(parsed.releaseId)) releases.set(parsed.releaseId, { people: new Set(), stops: new Map() });
    const release = releases.get(parsed.releaseId);
    for (const [id, score] of Object.entries(parsed.scores)) {
      release.people.add(row.userId);
      if (!release.stops.has(id)) release.stops.set(id, new Map());
      const byPerson = release.stops.get(id);
      if (!byPerson.has(row.userId)) byPerson.set(row.userId, score);
    }
  }
  return [...releases]
    .filter(([, release]) => release.people.size > 0)
    .map(([releaseId, release]) => ({
      releaseId,
      people: release.people.size,
      average: averageSlop([...release.stops.values()].flatMap((byPerson) => [...byPerson.values()])),
      stops: [...release.stops]
        .map(([id, byPerson]) => ({ id, average: averageSlop([...byPerson.values()]), count: byPerson.size }))
        .sort((a, b) => a.average - b.average),
    }));
}
