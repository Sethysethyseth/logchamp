const fs = require("fs");
const path = require("path");

/* The client file is an ES module that imports nothing: dropping `export` is
   enough to run it here (same approach as arenaPick.test.js). */
const src = fs.readFileSync(path.join(__dirname, "../../../client/src/lib/muscleWeeks.js"), "utf8");
const { muscleWeeks, periodLabel, trainedAgo } = new Function(
  `${src.replace(/^export /gm, "")}\nreturn { muscleWeeks, periodLabel, trainedAgo };`
)();

const DAY = 24 * 60 * 60 * 1000;

/* Periods shaped like the engine's: contiguous, the last one ending at `end`. */
const series = (end, lengthDays, values) =>
  values.map(([effectiveSets, stimulatingSets], k) => {
    const endMs = Date.parse(end) - (values.length - 1 - k) * lengthDays * DAY;
    return {
      periodStart: new Date(endMs - lengthDays * DAY).toISOString(),
      periodEnd: new Date(endMs).toISOString(),
      effectiveSets,
      stimulatingSets,
    };
  });

const END = "2026-12-21T23:59:59.999Z";

describe("muscleWeeks", () => {
  it("reads a weekly series, dated by the first day of each week", () => {
    const out = muscleWeeks(series(END, 7, [[4, 2], [8, 6]]));
    expect(out.daily).toBe(false);
    expect(out.title).toBe("Week by week");
    expect(out.columns.map((c) => c.label)).toEqual(["Dec 8", "Dec 15"]);
    expect(out.columns.map((c) => c.effectiveFrac)).toEqual([0.5, 1]);
    expect(out.columns.map((c) => c.stimulatingFrac)).toEqual([0.25, 0.75]);
  });

  it("reads a daily series, dated by the day each period ends", () => {
    const out = muscleWeeks(series(END, 1, [[3, 1], [0, null], [2, 2]]));
    expect(out.daily).toBe(true);
    expect(out.title).toBe("Day by day");
    expect(out.columns.map((c) => c.label)).toEqual(["Dec 19", "Dec 20", "Dec 21"]);
  });

  it("names the lifter's own day, not the UTC one", () => {
    // Midnight to midnight where this runs (the desktop is west of UTC, CI is on it).
    const from = new Date(2026, 11, 23).getTime() - 1;
    const day = { periodStart: new Date(from).toISOString(), periodEnd: new Date(from + DAY).toISOString() };
    expect(periodLabel(day, true)).toBe("Dec 23");
    expect(periodLabel(day, false)).toBe("Dec 23");
  });

  it("keeps a null stimulating value null", () => {
    const [a, b] = muscleWeeks(series(END, 7, [[5, null], [5, 4]])).columns;
    expect(a.stimulating).toBeNull();
    expect(a.stimulatingFrac).toBeNull();
    expect(a.effectiveFrac).toBe(1);
    expect(b.stimulatingFrac).toBe(0.8);
  });

  it("keeps every column of an all-zero series, at zero height", () => {
    const out = muscleWeeks(series(END, 7, [[0, null], [0, null], [0, null]]));
    expect(out.columns).toHaveLength(3);
    expect(out.columns.map((c) => c.effectiveFrac)).toEqual([0, 0, 0]);
  });

  it("labels one period, and every one up to six", () => {
    const one = muscleWeeks(series(END, 7, [[3, 1]]));
    expect(one.columns).toHaveLength(1);
    expect(one.columns[0].showLabel).toBe(true);
    const six = muscleWeeks(series(END, 7, Array(6).fill([1, 1])));
    expect(six.columns.every((c) => c.showLabel)).toBe(true);
  });

  it("labels every second of twelve periods", () => {
    const out = muscleWeeks(series(END, 7, Array(12).fill([1, 1])));
    expect(out.columns.map((c) => c.showLabel)).toEqual(
      Array.from({ length: 12 }, (_, i) => i % 2 === 0)
    );
  });

  it("dates across a year boundary", () => {
    const weekly = muscleWeeks(series("2027-01-11T23:59:59.999Z", 7, [[1, 1], [1, 1], [1, 1]]));
    expect(weekly.columns.map((c) => c.label)).toEqual(["Dec 22", "Dec 29", "Jan 5"]);
    const daily = muscleWeeks(series("2027-01-01T23:59:59.999Z", 1, [[1, 1], [1, 1]]));
    expect(daily.columns.map((c) => c.label)).toEqual(["Dec 31", "Jan 1"]);
  });

  it("has no columns without a series", () => {
    expect(muscleWeeks(undefined).columns).toEqual([]);
    expect(muscleWeeks([]).columns).toEqual([]);
  });
});

describe("trainedAgo", () => {
  it("says today, yesterday, or the number of days", () => {
    expect(trainedAgo(0)).toBe("trained today");
    expect(trainedAgo(1)).toBe("trained yesterday");
    expect(trainedAgo(9)).toBe("trained 9 days ago");
    expect(trainedAgo(undefined)).toBeNull();
  });
});
