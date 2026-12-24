/**
 * The slop check: the What's New tour asks for a score per feature, 1 (good)
 * to 10 (pure AI slop). One person's scores travel as one ordinary feedback
 * row in category "Slop", so the message is both readable as it stands and
 * exact enough to read back:
 *
 *   Slop check 2026-12-arena-floor
 *   flow: 3/10
 *   blocks: 7/10
 *   Note: the forecast is cool
 *
 * No imports: server/test/lib/slopCheck.test.js runs this file as it is.
 */
export const SLOP_CATEGORY = "Slop";
export const SLOP_MAX = 10;
export const SLOP_NOTE_MAX = 2000;

const HEAD = "Slop check ";
const NOTE = "Note: ";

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
    const m = /^([\w-]+): (\d+)\/10$/.exec(lines[i]);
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
 * sloppiest stop first. Taking the tour twice counts once: a person's newest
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
        .sort((a, b) => b.average - a.average),
    }));
}

/** What the app says back to one score. */
export function slopReaction(score) {
  if (score <= 2) return "Okay, we cooked.";
  if (score <= 4) return "Barely any slop. We'll take it.";
  if (score <= 6) return "Medium slop. Fair.";
  if (score <= 8) return "Ouch. Noted.";
  return "Pure slop. We're so sorry.";
}

/** The last card's line, from the average of what they scored (null = none). */
export function slopVerdict(average) {
  if (average === null) return "Zero scores. Mysterious. Respect.";
  if (average <= 2.5) return "Basically slop-free. Tell your friends.";
  if (average <= 4.5) return "A light drizzle of slop.";
  if (average <= 6.5) return "Half cooked, half slop.";
  if (average <= 8.5) return "That's a lot of slop. Back to work for us.";
  return "It's all slop. We'll go sit in the corner.";
}
