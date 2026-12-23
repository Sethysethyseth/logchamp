const {
  fetchAllTimeEnrichedSets,
  loadSummary,
  loadExerciseDetail,
  loadBlockRuns,
  loadBlockSummary,
} = require("../ai/analyticsAccess");
const { buildExerciseIndex } = require("../analytics");

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

// Optional date param in getSummary's idiom: date-only `to` bounds at
// end-of-day. Returns { ok: true, date|null } or { ok: false, error }.
function parseOptionalDate(raw, name, endOfDay = false) {
  if (raw == null || raw === "") return { ok: true, date: null };
  if (typeof raw !== "string") {
    return { ok: false, error: `${name} must be a date or ISO 8601 datetime` };
  }
  const trimmed = raw.trim();
  const date =
    endOfDay && DATE_ONLY_RE.test(trimmed)
      ? new Date(`${trimmed}T23:59:59.999Z`)
      : new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return { ok: false, error: `${name} must be a valid date or ISO 8601 datetime` };
  }
  return { ok: true, date };
}

const SCOPE_ERROR = "scope must be all or regular";

// ?scope= for the analytics reads. Missing or empty means all.
function parseScope(raw) {
  if (raw == null || raw === "") return { ok: true, scope: "all" };
  if (raw === "all" || raw === "regular") return { ok: true, scope: raw };
  return { ok: false, error: SCOPE_ERROR };
}

async function getSummary(req, res, next) {
  try {
    const userId = req.authUserId;

    if (!userId) {
      return res.status(401).json({
        error: "Authentication required",
      });
    }

    const rawFrom = req.query && req.query.from;
    const rawTo = req.query && req.query.to;

    if (typeof rawFrom !== "string" || !rawFrom.trim()) {
      return res.status(400).json({
        error: "from query parameter is required (a date or ISO 8601 datetime)",
      });
    }

    if (typeof rawTo !== "string" || !rawTo.trim()) {
      return res.status(400).json({
        error: "to query parameter is required (a date or ISO 8601 datetime)",
      });
    }

    const from = new Date(rawFrom);

    if (Number.isNaN(from.getTime())) {
      return res.status(400).json({
        error: "from must be a valid date or ISO 8601 datetime",
      });
    }

    // A date-only `to` means "through that day" - bound at end-of-day so a
    // session performed later on the `to` date is still included.
    const to = DATE_ONLY_RE.test(rawTo.trim())
      ? new Date(`${rawTo.trim()}T23:59:59.999Z`)
      : new Date(rawTo);

    if (Number.isNaN(to.getTime())) {
      return res.status(400).json({
        error: "to must be a valid date or ISO 8601 datetime",
      });
    }

    if (from.getTime() > to.getTime()) {
      return res.status(400).json({
        error: "from must not be after to",
      });
    }

    const scopeParsed = parseScope(req.query && req.query.scope);
    if (!scopeParsed.ok) {
      return res.status(400).json({ error: scopeParsed.error });
    }

    // Cross-user isolation happens in loadSummary: every set is reached
    // exclusively through a session owned by the authed user.
    return res.json(
      await loadSummary(userId, { from, to, scope: scopeParsed.scope })
    );
  } catch (err) {
    return next(err);
  }
}

async function getExerciseIndex(req, res, next) {
  try {
    const userId = req.authUserId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const scopeParsed = parseScope(req.query && req.query.scope);
    if (!scopeParsed.ok) {
      return res.status(400).json({ error: scopeParsed.error });
    }

    const enriched = await fetchAllTimeEnrichedSets(userId, {
      scope: scopeParsed.scope,
    });
    return res.json({ exercises: buildExerciseIndex(enriched) });
  } catch (err) {
    return next(err);
  }
}

async function getExerciseDetail(req, res, next) {
  try {
    const userId = req.authUserId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const rawExerciseId = req.query && req.query.exerciseId;
    const rawUserExerciseId = req.query && req.query.userExerciseId;
    const hasExerciseId = typeof rawExerciseId === "string" && rawExerciseId.trim() !== "";
    const hasUserExerciseId =
      typeof rawUserExerciseId === "string" && rawUserExerciseId.trim() !== "";

    if (hasExerciseId === hasUserExerciseId) {
      return res.status(400).json({
        error: "exactly one of exerciseId or userExerciseId is required",
      });
    }

    let userExerciseId = null;
    if (hasUserExerciseId) {
      userExerciseId = Number(rawUserExerciseId.trim());
      if (!Number.isInteger(userExerciseId)) {
        return res.status(400).json({ error: "userExerciseId must be an integer" });
      }
    }

    const fromParsed = parseOptionalDate(req.query && req.query.from, "from");
    if (!fromParsed.ok) return res.status(400).json({ error: fromParsed.error });
    const toParsed = parseOptionalDate(req.query && req.query.to, "to", true);
    if (!toParsed.ok) return res.status(400).json({ error: toParsed.error });
    if (
      fromParsed.date &&
      toParsed.date &&
      fromParsed.date.getTime() > toParsed.date.getTime()
    ) {
      return res.status(400).json({ error: "from must not be after to" });
    }

    const scopeParsed = parseScope(req.query && req.query.scope);
    if (!scopeParsed.ok) {
      return res.status(400).json({ error: scopeParsed.error });
    }

    const detail = await loadExerciseDetail(userId, {
      exerciseId: hasExerciseId ? rawExerciseId.trim() : undefined,
      userExerciseId: userExerciseId ?? undefined,
      from: fromParsed.date ?? undefined,
      to: toParsed.date ?? undefined,
      scope: scopeParsed.scope,
    });

    if (detail === null) {
      return res.status(404).json({ error: "No logged sets for that exercise" });
    }
    return res.json(detail);
  } catch (err) {
    return next(err);
  }
}

const INTEGER_RE = /^-?\d+$/;
const MAX_INT4 = 2147483647;

async function getBlockRuns(req, res, next) {
  try {
    const userId = req.authUserId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    return res.json(await loadBlockRuns(userId));
  } catch (err) {
    return next(err);
  }
}

async function getBlockRunSummary(req, res, next) {
  try {
    const userId = req.authUserId;
    if (!userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const rawId = req.params && req.params.id;
    if (typeof rawId !== "string" || !INTEGER_RE.test(rawId.trim())) {
      return res.status(400).json({ error: "Block run id must be an integer" });
    }
    const runId = Number(rawId.trim());

    // Out-of-range ids cannot exist; they take the same 404 as a missing run
    // or another user's run, so the response never reveals which it was.
    const summary =
      runId > 0 && runId <= MAX_INT4
        ? await loadBlockSummary(userId, runId)
        : null;
    if (summary === null) {
      return res.status(404).json({ error: "Block run not found" });
    }
    return res.json(summary);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSummary,
  getExerciseIndex,
  getExerciseDetail,
  getBlockRuns,
  getBlockRunSummary,
};
