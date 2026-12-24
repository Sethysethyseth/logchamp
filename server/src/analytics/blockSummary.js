// Block summary: analytics for ONE block run, measured in block weeks.
// Pure - no Prisma, no clock. The caller passes `now`; every number here is
// pinned by its inputs so fixtures can assert them exactly.
//
// Inputs (shapes as loaded by analyticsAccess.loadBlockSummary):
// - run:       { id, startedAt, endedAt }
// - template:  BlockTemplate with weeks -> workouts -> exercises ->
//              blockWorkoutSets (blockWeekInclude shape)
// - sessions:  WorkoutSession rows { id, blockRunId, blockWeekOrder,
//              blockWorkoutOrder, performedAt, completedAt, sets: [{ order,
//              weight, reps, rir, rpe, durationSec, side, sessionExercise:
//              { id, exerciseName, exerciseId, userExerciseId, plan } }] }
//              Sessions whose blockRunId is not run.id are ignored.
// - userIndex: buildUserExerciseIndex(...) for user-exercise identity
// - offBlockCount: completed non-block sessions inside the run's window
//   (counted by the loader; passed through)

const { enrichSet } = require("./enrichSet");
const { computeExecutionFidelity } = require("./planVsActual");
const { estimateOneRepMax } = require("./setMetrics");
const { normalizeExerciseName } = require("./normalize");
const { analyzeLiftForecast } = require("./blockForecast");
const { countSets } = require("./sides");

const DAY_MS = 24 * 60 * 60 * 1000;
// No finish date once the last completed day is older than this.
const STALE_AFTER_MS = 21 * DAY_MS;

function round2(n) {
  return Math.round(n * 100) / 100;
}

function sortedByOrder(items) {
  return [...(items || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
}

function toIso(value) {
  if (value == null) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function isCoreLogged(set) {
  if (set.durationSec != null) return true;
  return set.weight != null && set.reps != null;
}

// Strength candidate for "top set": weight and reps, not a timed hold.
function isLoadedSet(set) {
  return set.weight != null && set.reps != null;
}

function heavier(a, b) {
  if (!b) return a;
  if (a.weight !== b.weight) return a.weight > b.weight ? a : b;
  return a.reps >= b.reps ? a : b;
}

// Same identity rule as the engine: enrichSet's resolution (catalog id, or
// `user:<id>` for user exercises), else `name:<normalized>` like
// lastPerformance. Returns { key, name } or null.
function liftIdentity(fields, userIndex) {
  const { resolution } = enrichSet(
    {
      exerciseName: fields.exerciseName ?? null,
      exerciseId: fields.exerciseId ?? null,
      userExerciseId: fields.userExerciseId ?? null,
    },
    userIndex
  );
  if (resolution.resolved && resolution.catalogEntry && resolution.catalogEntry.id) {
    return { key: resolution.catalogEntry.id, name: resolution.catalogEntry.name };
  }
  const normalized = normalizeExerciseName(fields.exerciseName);
  if (!normalized) return null;
  return { key: `name:${normalized}`, name: fields.exerciseName };
}

// Logged sets of one session, a left and a right row counted as one set.
function loggedSetCount(session) {
  const byExercise = new Map();
  for (const set of session.sets || []) {
    if (!isCoreLogged(set)) continue;
    const key = set.sessionExercise ? set.sessionExercise.id : null;
    if (!byExercise.has(key)) byExercise.set(key, []);
    byExercise.get(key).push(set);
  }
  let total = 0;
  for (const sets of byExercise.values()) total += countSets(sets);
  return total;
}

function plannedSetCount(exercise) {
  const rows = exercise.blockWorkoutSets || [];
  if (rows.length > 0) return rows.length;
  return exercise.targetSets != null && exercise.targetSets > 0
    ? exercise.targetSets
    : 0;
}

// Heaviest planned set with a weight; tie to higher reps (null reps lowest).
function plannedHeavier(a, b) {
  if (!b) return a;
  if (a.weight !== b.weight) return a.weight > b.weight ? a : b;
  return (a.reps ?? 0) > (b.reps ?? 0) ? a : b;
}

// The session a day is reported from: completed first, then newest.
function preferredSession(sessions) {
  const time = (s) => new Date(s.performedAt ?? 0).getTime() || 0;
  return [...sessions].sort(
    (a, b) =>
      (b.completedAt != null) - (a.completedAt != null) ||
      time(b) - time(a) ||
      (b.id || 0) - (a.id || 0)
  )[0];
}

// One row per planned day, template order.
function buildDays(weeksIn, runSessions, ended) {
  const days = [];
  for (const week of weeksIn) {
    for (const workout of sortedByOrder(week.workouts)) {
      const matching = runSessions.filter(
        (s) =>
          s.blockWeekOrder === week.order && s.blockWorkoutOrder === workout.order
      );
      const chosen = matching.length > 0 ? preferredSession(matching) : null;
      let plannedSets = 0;
      for (const ex of workout.exercises || []) plannedSets += plannedSetCount(ex);
      let loggedSets = 0;
      for (const s of matching) loggedSets += loggedSetCount(s);
      days.push({
        week: week.order,
        day: workout.order,
        name: workout.name ?? null,
        status: chosen ? (chosen.completedAt != null ? "done" : "open") : null,
        performedAt: chosen ? toIso(chosen.performedAt) : null,
        plannedSets,
        loggedSets,
      });
    }
  }

  let lastDone = -1;
  days.forEach((d, i) => {
    if (d.status === "done") lastDone = i;
  });
  let nextTaken = false;
  days.forEach((d, i) => {
    if (d.status != null) return;
    if (ended || i < lastDone) {
      d.status = "skipped";
    } else if (!nextTaken) {
      d.status = "next";
      nextTaken = true;
    } else {
      d.status = "upcoming";
    }
  });
  return days;
}

// When the remaining days would be finished at the pace of the done ones.
function buildFinish({ run, weeksTotal, days, now }) {
  if (run.endedAt != null) return null;
  const startedAt = toIso(run.startedAt);
  const nowIso = toIso(now);
  if (startedAt == null || nowIso == null) return null;

  const done = days
    .filter((d) => d.status === "done" && d.performedAt != null)
    .map((d) => Date.parse(d.performedAt))
    .sort((a, b) => a - b);
  const remaining = days.filter(
    (d) => d.status === "open" || d.status === "next" || d.status === "upcoming"
  ).length;
  if (remaining === 0 || done.length < 2) return null;

  const first = done[0];
  const last = done[done.length - 1];
  const gap = (last - first) / (done.length - 1);
  const nowMs = Date.parse(nowIso);
  if (gap === 0 || nowMs - last > STALE_AFTER_MS) return null;

  const date = Math.max(last + gap, nowMs) + gap * (remaining - 1);
  return {
    date: toIso(new Date(date)),
    plannedEnd: toIso(new Date(Date.parse(startedAt) + weeksTotal * 7 * DAY_MS)),
  };
}

function buildOutlook(lifts, finish) {
  const counts = { ahead: 0, on: 0, behind: 0 };
  let calls = 0;
  let inRange = 0;
  let errorSumPct = 0;
  for (const { lift, errorSumPct: liftError } of lifts) {
    if (lift.status != null) counts[lift.status] += 1;
    if (!lift.accuracy) continue;
    calls += lift.accuracy.calls;
    inRange += lift.accuracy.inRange;
    errorSumPct += liftError;
  }
  return {
    ...counts,
    accuracy:
      calls === 0
        ? null
        : { calls, inRange, meanErrorPct: Math.round((errorSumPct / calls) * 10) / 10 },
    finish,
  };
}

function buildBlockSummary({
  run,
  template,
  sessions,
  userIndex = new Map(),
  offBlockCount = 0,
  now,
} = {}) {
  const weeksIn = sortedByOrder(template && template.weeks);
  const runSessions = (sessions || []).filter(
    (s) => s && run && s.blockRunId === run.id
  );

  // --- currentWeek: highest week with a logged workout (completed, or at
  // least one core-logged set), else 1.
  let currentWeek = 1;
  for (const s of runSessions) {
    if (s.blockWeekOrder == null) continue;
    const logged =
      s.completedAt != null || (s.sets || []).some((set) => isCoreLogged(set));
    if (logged && s.blockWeekOrder > currentWeek) currentWeek = s.blockWeekOrder;
  }

  // --- progress
  let daysDone = 0;
  let daysTotal = 0;
  const thisWeek = { done: 0, total: 0 };
  for (const week of weeksIn) {
    for (const workout of sortedByOrder(week.workouts)) {
      const done = runSessions.some(
        (s) =>
          s.completedAt != null &&
          s.blockWeekOrder === week.order &&
          s.blockWorkoutOrder === workout.order
      );
      daysTotal += 1;
      if (done) daysDone += 1;
      if (week.order === currentWeek) {
        thisWeek.total += 1;
        if (done) thisWeek.done += 1;
      }
    }
  }

  // --- lifts in template order (first appearance wins the name)
  const lifts = new Map();
  for (const week of weeksIn) {
    for (const workout of sortedByOrder(week.workouts)) {
      for (const ex of sortedByOrder(workout.exercises)) {
        const id = liftIdentity(ex, userIndex);
        if (!id) continue;
        let lift = lifts.get(id.key);
        if (!lift) {
          lift = {
            key: id.key,
            name: id.name,
            perSide: false,
            weeks: new Map(),
          };
          lifts.set(id.key, lift);
        }
        if (ex.perSide === true) lift.perSide = true;
        for (const ps of ex.blockWorkoutSets || []) {
          if (ps.weight == null) continue;
          const cell = liftWeek(lift, week.order);
          if (cell.planned == null || ps.weight > cell.planned) {
            cell.planned = ps.weight;
          }
          if (ps.durationSec == null && ps.weight > 0) {
            const entry = { weight: ps.weight, reps: ps.reps ?? null };
            cell.plannedTop = plannedHeavier(entry, cell.plannedTop);
          }
        }
      }
    }
  }

  const ended = run.endedAt != null;
  const days = buildDays(weeksIn, runSessions, ended);
  markOpenWeeks({ weeksIn, days, lifts, userIndex });

  // --- walk logged sets once: weekly logged counts, lift tops, fidelity input
  const loggedByWeek = new Map();
  const enriched = [];
  const planLookup = {};
  for (const s of runSessions) {
    if (s.blockWeekOrder != null) {
      loggedByWeek.set(
        s.blockWeekOrder,
        (loggedByWeek.get(s.blockWeekOrder) || 0) + loggedSetCount(s)
      );
    }
    for (const set of s.sets || []) {
      const se = set.sessionExercise || null;
      let planKey = null;
      if (se && se.plan && Array.isArray(se.plan.sets) && se.plan.sets.length > 0) {
        planKey = `block:${se.id}`;
        planLookup[planKey] = se.plan;
      }
      enriched.push(
        enrichSet(
          {
            performedAt: s.performedAt,
            exerciseName: se ? se.exerciseName : null,
            exerciseId: se ? se.exerciseId : null,
            userExerciseId: se ? se.userExerciseId : null,
            weight: set.weight,
            reps: set.reps,
            rir: set.rir,
            rpe: set.rpe,
            durationSec: set.durationSec,
            order: set.order,
            side: set.side,
            templateExerciseId: planKey,
          },
          userIndex
        )
      );

      if (!se || s.blockWeekOrder == null || !isLoadedSet(set)) continue;
      const id = liftIdentity(se, userIndex);
      const lift = id && lifts.get(id.key);
      if (!lift) continue;
      const side = set.side === "L" || set.side === "R" ? set.side : null;
      if (side) lift.perSide = true;
      const cell = liftWeek(lift, s.blockWeekOrder);
      const entry = { weight: set.weight, reps: set.reps };
      cell.top = heavier(entry, cell.top);
      if (cell.soFar && s.completedAt != null) cell.soFar.top = heavier(entry, cell.soFar.top);
      if (side === "L") cell.left = heavier(entry, cell.left);
      if (side === "R") cell.right = heavier(entry, cell.right);
    }
  }

  // --- weeks
  const weeks = weeksIn.map((week) => {
    let plannedSets = 0;
    for (const workout of week.workouts || []) {
      for (const ex of workout.exercises || []) plannedSets += plannedSetCount(ex);
    }
    return {
      week: week.order,
      plannedSets,
      loggedSets: loggedByWeek.get(week.order) || 0,
    };
  });

  // --- onPlan
  let plannedToDate = 0;
  let loggedToDate = 0;
  for (const w of weeks) {
    if (w.week > currentWeek) continue;
    plannedToDate += w.plannedSets;
    loggedToDate += w.loggedSets;
  }
  const onPlanPct =
    plannedToDate === 0 ? null : Math.round((loggedToDate / plannedToDate) * 100);

  const finished = Array.from(lifts.values()).map((lift) =>
    finishLift(lift, weeksIn, currentWeek, ended)
  );

  return {
    run: {
      id: run.id,
      name: template && template.name != null ? template.name : null,
      startedAt: toIso(run.startedAt),
      endedAt: toIso(run.endedAt),
      weeksTotal: weeksIn.length,
      currentWeek,
    },
    progress: { daysDone, daysTotal, thisWeek },
    weeks,
    days,
    lifts: finished.map((f) => f.lift),
    outlook: buildOutlook(
      finished,
      buildFinish({ run, weeksTotal: weeksIn.length, days, now })
    ),
    onPlan: {
      fidelity: computeExecutionFidelity(enriched, planLookup),
      onPlanPct,
    },
    offBlockWorkouts: offBlockCount,
    asOf: toIso(now),
  };
}

function liftWeek(lift, weekOrder) {
  let cell = lift.weeks.get(weekOrder);
  if (!cell) {
    cell = { top: null, left: null, right: null, planned: null, plannedTop: null, soFar: null };
    lift.weeks.set(weekOrder, cell);
  }
  return cell;
}

/**
 * A week is open for a lift while a day that plans it is still to be finished,
 * or was never reached because the block was stopped. Such a week gets soFar: the plan of the days already behind, and (filled in
 * by the walk over the sets) the top set of its finished workouts.
 */
function markOpenWeeks({ weeksIn, days, lifts, userIndex }) {
  const lastDone = days.map((d) => d.status).lastIndexOf("done");
  const behindDays = new Set(
    days
      .filter((d, i) => d.status === "done" || (d.status === "skipped" && i < lastDone))
      .map((d) => `${d.week}:${d.day}`)
  );
  for (const week of weeksIn) {
    const open = new Set();
    const behind = new Map();
    for (const workout of sortedByOrder(week.workouts)) {
      const isBehind = behindDays.has(`${week.order}:${workout.order}`);
      for (const ex of workout.exercises || []) {
        const id = liftIdentity(ex, userIndex);
        if (!id) continue;
        if (!isBehind) {
          open.add(id.key);
          continue;
        }
        for (const ps of ex.blockWorkoutSets || []) {
          if (ps.durationSec != null || !(ps.weight > 0)) continue;
          const entry = { weight: ps.weight, reps: ps.reps ?? null };
          behind.set(id.key, plannedHeavier(entry, behind.get(id.key)));
        }
      }
    }
    for (const key of open) {
      liftWeek(lifts.get(key), week.order).soFar = { top: null, plannedTop: behind.get(key) ?? null };
    }
  }
}

function epleyOf(set) {
  return set ? estimateOneRepMax(set.weight, set.reps).epley : null;
}

function finishLift(lift, weeksIn, currentWeek, ended) {
  const weeks = weeksIn.map((week) => {
    const cell = lift.weeks.get(week.order) || {
      top: null,
      left: null,
      right: null,
      planned: null,
      plannedTop: null,
    };
    return {
      week: week.order,
      top: cell.top,
      left: lift.perSide ? cell.left : null,
      right: lift.perSide ? cell.right : null,
      planned: cell.planned,
      plannedTop: cell.plannedTop,
    };
  });
  const soFarOf = (w) => lift.weeks.get(w.week)?.soFar ?? null;

  // e1rm only when every top and planned top there is can be estimated.
  const tops = weeks
    .flatMap((w) => [w.top, w.plannedTop, soFarOf(w)?.top, soFarOf(w)?.plannedTop])
    .filter(Boolean);
  const metric =
    tops.length > 0 && tops.every((t) => epleyOf(t) > 0) ? "e1rm" : "weight";
  const valueOf = (set) => {
    if (!set) return null;
    const value = metric === "e1rm" ? epleyOf(set) : set.weight;
    return value > 0 ? value : null;
  };
  const series = weeks.map((w) => {
    const soFar = soFarOf(w);
    return {
      week: w.week,
      actual: valueOf(w.top),
      planned: valueOf(w.plannedTop),
      soFar: soFar && { actual: valueOf(soFar.top), planned: valueOf(soFar.plannedTop) },
    };
  });
  const { result, errorSumPct } = analyzeLiftForecast({
    weeks: series,
    currentWeek,
    ended,
  });
  const rounded = (v) => (v == null ? null : round2(v));
  weeks.forEach((w, i) => {
    w.actualValue = rounded(series[i].actual);
    w.plannedValue = rounded(series[i].planned);
    w.predicted = result.predicted[w.week] ?? null;
  });

  const withE1rm = weeks
    .map((w) => (w.top ? estimateOneRepMax(w.top.weight, w.top.reps).epley : null))
    .filter((v) => v != null);
  const first = withE1rm.length > 0 ? withE1rm[0] : null;
  const latest = withE1rm.length > 0 ? withE1rm[withE1rm.length - 1] : null;

  return {
    lift: {
      key: lift.key,
      name: lift.name,
      perSide: lift.perSide,
      weeks,
      e1rm: {
        first: first == null ? null : round2(first),
        latest: latest == null ? null : round2(latest),
        delta: first == null ? null : round2(latest - first),
      },
      metric,
      pace: result.pace,
      status: result.status,
      forecast: result.forecast,
      forecastReason: result.reason,
      accuracy: result.accuracy,
    },
    errorSumPct,
  };
}

module.exports = { buildBlockSummary };
