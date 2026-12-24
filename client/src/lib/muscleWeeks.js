/* The open Muscles row: one column per period of that muscle's series.
 * Imports nothing, so the server unit lane can load it. */

const DAY_MS = 24 * 60 * 60 * 1000;
const LABEL_ALL_MAX = 6;

/**
 * "Dec 21": the lifter's own day a period stands for. A daily one is that day,
 * a weekly one its first. Periods run from midnight to midnight where the
 * lifter is, so the day is read from its middle: noon stays on the right date
 * in every time zone and across a clock change.
 */
export function periodLabel(period, daily) {
  const noon = daily
    ? Date.parse(period.periodEnd) - DAY_MS / 2
    : Date.parse(period.periodStart) + DAY_MS / 2;
  return new Date(noon).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** The series carries no granularity: a period about one day long is a day. */
function isDaily(series) {
  const first = series[0];
  if (!first) return false;
  return Date.parse(first.periodEnd) - Date.parse(first.periodStart) < 1.5 * DAY_MS;
}

/** { daily, title, columns }. Bar fractions share one scale per muscle. */
export function muscleWeeks(series) {
  const periods = Array.isArray(series) ? series : [];
  const daily = isDaily(periods);
  const max = periods.reduce(
    (top, p) => Math.max(top, p.effectiveSets ?? 0, p.stimulatingSets ?? 0),
    0
  );
  const frac = (value) => (max > 0 ? value / max : 0);
  const thin = periods.length > LABEL_ALL_MAX;
  const columns = periods.map((p, i) => {
    const effective = p.effectiveSets ?? 0;
    const stimulating = p.stimulatingSets ?? null;
    return {
      key: p.periodStart,
      label: periodLabel(p, daily),
      showLabel: !thin || i % 2 === 0,
      effective,
      stimulating,
      effectiveFrac: frac(effective),
      stimulatingFrac: stimulating === null ? null : frac(stimulating),
    };
  });
  return { daily, title: daily ? "Day by day" : "Week by week", columns };
}

/** "trained today" / "yesterday" / "N days ago"; null when unknown. */
export function trainedAgo(days) {
  if (!Number.isFinite(days)) return null;
  if (days <= 0) return "trained today";
  if (days === 1) return "trained yesterday";
  return `trained ${days} days ago`;
}
