// Block forecast: plan against actual for ONE lift, where it is heading, and
// how good the earlier calls were. Pure - no Prisma, no clock.
//
// Input weeks: [{ week, actual, planned }], both values in the lift's metric.
// Zero, negative and non-finite values count as null. Numbers are kept
// unrounded until they are output.
//
// A week still being trained carries soFar: { actual, planned }, both over the
// days already behind the lifter. Its own actual is only part of a week, so it
// is compared like for like and never scored or trended until the week is in.

const RECENT_PAIRS = 3;
const MIN_PLAN_PAIRS = 2;
const MIN_TREND_ACTUALS = 3;
const STATUS_BAND_PCT = 2;
const MAX_SLOPE_FRACTION = 0.025;
const MIN_SPREAD = 0.02;
const MAX_BAND = 0.15;
// Absorbs binary floating point noise at boundaries (102 / 100 is otherwise
// "more than 2 percent" ahead).
const EPSILON = 1e-9;

function round1(n) {
  return Math.round(n * 10) / 10 + 0;
}

function round2(n) {
  return Math.round(n * 100) / 100 + 0;
}

function positiveOrNull(n) {
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function pairsOf(weeks) {
  return weeks.map((w) => w.soFar ?? w).filter((w) => w.actual != null && w.planned != null);
}

function recentRatio(pairs) {
  const ratios = pairs.slice(-RECENT_PAIRS).map((w) => w.actual / w.planned);
  const r = median(ratios);
  return { r, spread: Math.max(...ratios.map((x) => Math.abs(x - r))) / r };
}

// value = planned * r. Returns (entry) -> value, or null when not usable.
function planModel(history) {
  const pairs = pairsOf(history);
  if (pairs.length < MIN_PLAN_PAIRS) return null;
  const { r, spread } = recentRatio(pairs);
  return { spread, valueFor: (w) => (w.planned == null ? null : w.planned * r) };
}

// Theil-Sen line over all actuals by week number, slope clamped.
function trendModel(history) {
  const points = history.filter((w) => w.actual != null && !w.soFar);
  if (points.length < MIN_TREND_ACTUALS) return null;

  const slopes = [];
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const run = points[j].week - points[i].week;
      if (run !== 0) slopes.push((points[j].actual - points[i].actual) / run);
    }
  }
  if (slopes.length === 0) return null;

  const limit = MAX_SLOPE_FRACTION * points[points.length - 1].actual;
  const slope = Math.max(-limit, Math.min(limit, median(slopes)));
  const intercept = median(points.map((p) => p.actual - slope * p.week));
  const lineAt = (week) => intercept + slope * week;

  let spread = 0;
  for (const p of points) {
    const line = lineAt(p.week);
    if (line > 0) spread = Math.max(spread, Math.abs(p.actual - line) / line);
  }
  return { spread, valueFor: (w) => lineAt(w.week) };
}

// One week's call, unrounded, or null when there is no positive value.
function call(model, week, lastActualWeek) {
  const value = positiveOrNull(model.valueFor(week));
  if (value == null) return null;
  const h = week.week - lastActualWeek;
  const band = Math.min(MAX_BAND, Math.max(MIN_SPREAD, model.spread) * Math.sqrt(h));
  return { value, low: value * (1 - band), high: value * (1 + band) };
}

function roundCall(c) {
  return { value: round2(c.value), low: round2(c.low), high: round2(c.high) };
}

// The calls the same rules would have made, each from earlier weeks only.
function backtest(weeks) {
  const predicted = {};
  let calls = 0;
  let inRange = 0;
  let errorSumPct = 0;

  for (let i = 0; i < weeks.length; i += 1) {
    const week = weeks[i];
    if (week.actual == null || week.soFar) continue;
    const earlier = weeks.slice(0, i);
    const earlierActuals = earlier.filter((w) => w.actual != null);
    if (earlierActuals.length === 0) continue;

    const model = (week.planned != null && planModel(earlier)) || trendModel(earlier);
    if (!model) continue;
    const c = call(model, week, earlierActuals[earlierActuals.length - 1].week);
    if (!c) continue;

    predicted[week.week] = roundCall(c);
    calls += 1;
    if (week.actual >= c.low - EPSILON && week.actual <= c.high + EPSILON) inRange += 1;
    errorSumPct += (Math.abs(week.actual - c.value) / c.value) * 100;
  }

  const accuracy =
    calls === 0 ? null : { calls, inRange, meanErrorPct: round1(errorSumPct / calls) };
  return { predicted, accuracy, errorSumPct };
}

function forecastWeeks(weeks, currentWeek) {
  const actuals = weeks.filter((w) => w.actual != null);
  const lastActualWeek = actuals.length > 0 ? actuals[actuals.length - 1].week : null;
  const remaining = weeks.filter(
    (w) => (lastActualWeek == null || w.week > lastActualWeek) && w.week >= currentWeek
  );
  if (remaining.length === 0) return { forecast: null, reason: "complete" };

  let method = "plan";
  let model = remaining.some((w) => w.planned != null) ? planModel(weeks) : null;
  if (!model) {
    method = "trend";
    model = trendModel(weeks);
  }
  if (!model) return { forecast: null, reason: "needs-data" };

  const entries = [];
  let peak = null;
  let peakValue = -Infinity;
  for (const w of remaining) {
    const c = call(model, w, lastActualWeek);
    if (!c) continue;
    const entry = {
      week: w.week,
      ...roundCall(c),
      planned: w.planned == null ? null : round2(w.planned),
    };
    entries.push(entry);
    if (c.value > peakValue + EPSILON) {
      peak = entry;
      peakValue = c.value;
    }
  }
  if (entries.length === 0) return { forecast: null, reason: "needs-data" };
  return { forecast: { method, weeks: entries, peak: { ...peak } }, reason: null };
}

// buildLiftForecast plus the unrounded error total, so a caller can average
// accuracy across lifts without compounding rounding.
function analyzeLiftForecast({ weeks, currentWeek = 1, ended = false } = {}) {
  const clean = (weeks || [])
    .map((w) => ({
      week: w.week,
      actual: positiveOrNull(w.actual),
      planned: positiveOrNull(w.planned),
      soFar: w.soFar
        ? { actual: positiveOrNull(w.soFar.actual), planned: positiveOrNull(w.soFar.planned) }
        : null,
    }))
    .sort((a, b) => a.week - b.week);

  let pace = null;
  let status = null;
  const pairs = pairsOf(clean);
  if (pairs.length > 0) {
    const percent = (recentRatio(pairs).r - 1) * 100;
    pace = round1(percent);
    if (percent > STATUS_BAND_PCT + EPSILON) status = "ahead";
    else if (percent < -STATUS_BAND_PCT - EPSILON) status = "behind";
    else status = "on";
  }

  const { forecast, reason } = ended
    ? { forecast: null, reason: "ended" }
    : forecastWeeks(clean, currentWeek);
  const { predicted, accuracy, errorSumPct } = backtest(clean);

  return {
    result: { pace, status, forecast, reason, predicted, accuracy },
    errorSumPct,
  };
}

function buildLiftForecast(input) {
  return analyzeLiftForecast(input).result;
}

module.exports = { buildLiftForecast, analyzeLiftForecast };
