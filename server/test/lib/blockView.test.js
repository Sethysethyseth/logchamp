const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. */
const load = (name, out) =>
  new Function(
    fs
      .readFileSync(path.join(__dirname, "../../../client/src/lib", name), "utf8")
      .replace(/^import [^;]*;/gm, "")
      .replace(/^export /gm, "") + `\nreturn { ${out} };`
  )();
const V = load(
  "blockView.js",
  "sortRuns, scopeInView, autoScope, overallPace, signedPct, setsDonePct, finishLine, liftLine, liftsToShow, boardRows, dayLine, runLine"
);
const { plotRange, niceTicks } = load("blockPlot.js", "plotRange, niceTicks");
const day = (iso) => iso.slice(5, 10);

describe("which view opens", () => {
  const base = { linkedBlock: null, saved: null, auto: null, runsReady: true, runCount: 2 };
  test("a block link wins, then the last tap, then the opening guess", () => {
    expect(V.scopeInView({ ...base, linkedBlock: 3, saved: "all" })).toBe("blocks");
    expect(V.scopeInView({ ...base, saved: "all", auto: "blocks" })).toBe("all");
    expect(V.scopeInView({ ...base, auto: "regular" })).toBe("regular");
    expect(V.scopeInView(base)).toBe(null);
  });
  test("Blocks with no block left reads as Regular, but not before the list has loaded", () => {
    expect(V.scopeInView({ ...base, saved: "blocks", runCount: 0 })).toBe("regular");
    expect(V.scopeInView({ ...base, saved: "blocks", runCount: 0, runsReady: false })).toBe("blocks");
  });
  test("a running block never takes over from regular training", () => {
    expect(V.autoScope({ runCount: 1, regularWorkouts: 1, blockWorkouts: 20 })).toBe("regular");
    expect(V.autoScope({ runCount: 1, regularWorkouts: 0, blockWorkouts: 20 })).toBe("blocks");
    expect(V.autoScope({ runCount: 1, regularWorkouts: 0, blockWorkouts: 0 })).toBe("regular");
    expect(V.autoScope({ runCount: 0, regularWorkouts: 0, blockWorkouts: 5 })).toBe("regular");
  });
  test("runs: running first, then trained most recently", () => {
    const runs = [
      { id: 1, active: false, startedAt: "2026-10-01", lastWorkoutAt: "2026-11-20" },
      { id: 2, active: true, startedAt: "2026-09-01", lastWorkoutAt: null },
      { id: 3, active: false, startedAt: "2026-11-01", lastWorkoutAt: "2026-11-02" },
    ];
    expect(V.sortRuns(runs).map((r) => r.id)).toEqual([2, 1, 3]);
    expect(V.sortRuns(undefined)).toEqual([]);
  });
});

describe("what it says", () => {
  test("pace over the lifts that have one", () => {
    expect(V.overallPace([{ pace: 3 }, { pace: -2 }, { pace: null }])).toEqual({ pct: 0.5, lifts: 2 });
    expect(V.overallPace([{ pace: null }])).toBe(null);
    expect([2.1, 0, -3].map(V.signedPct)).toEqual(["+2.1%", "0%", "−3%"]);
  });
  test("sets done looks only at days behind you", () => {
    const d = (status, loggedSets, plannedSets = 10) => ({ status, loggedSets, plannedSets });
    expect(V.setsDonePct([d("skipped", 0), d("done", 10), d("open", 1), d("upcoming", 0)])).toBe(50);
    // Stopped after two days: the days never reached do not count against it.
    expect(V.setsDonePct([d("done", 10), d("done", 10), d("skipped", 0), d("skipped", 0)])).toBe(100);
    expect(V.setsDonePct([d("next", 0)])).toBe(null);
  });
  test("finish against the calendar", () => {
    const at = (date) => V.finishLine({ date, plannedEnd: "2026-12-20T00:00:00Z" }, day);
    expect(at("2026-12-25T00:00:00Z")).toBe("At your rhythm you finish 12-25, 5 days after the plan.");
    expect(at("2026-12-20T12:00:00Z")).toBe("At your rhythm you finish 12-20, right with the plan.");
    expect(at("2026-12-15T00:00:00Z")).toMatch("5 days before the plan");
    expect(V.finishLine(null, day)).toBe(null);
  });
  test("a lift's line: heading, holding, not started, too early, ended", () => {
    const lb = (n) => `${n} lbs`;
    const lift = (weeks, more) => ({ metric: "weight", weeks, ...more });
    const w = (week, actualValue, plannedValue = null) => ({ week, actualValue, plannedValue });
    const peak = (value) => ({ forecast: { peak: { week: 4, value } } });
    expect(V.liftLine(lift([w(1, 100)], peak(110)), lb)).toBe("Heading for ~110 lbs top set in week 4");
    expect(V.liftLine(lift([w(1, 100)], peak(100)), lb)).toBe("Holding around 100 lbs top set");
    expect(V.liftLine(lift([w(1, null, 90), w(2, null, 95)]), lb)).toBe("Planned to reach ~95 lbs top set in week 2");
    expect(V.liftLine(lift([w(1, null)]), lb)).toBe("Not logged in this block yet");
    expect(V.liftLine(lift([w(1, 100)], { forecastReason: "needs-data" }), lb)).toMatch("100 lbs top set so far");
    expect(V.liftLine(lift([w(1, 100, 105)], { forecastReason: "ended" }), lb)).toBe("Ended at 100 lbs top set, planned 105 lbs");
  });
  test("lift rows: graphs first, then lifts with only sets to compare; the rest stay out", () => {
    const lifts = [
      { key: "a", weeks: [{ top: null, plannedValue: null }] },
      { key: "b", weeks: [{ top: { weight: 100, reps: 5 } }] },
      { key: "c", weeks: [{ top: null, plannedValue: null }] },
    ];
    const rows = V.liftsToShow(lifts, [{ exerciseId: "a", volumeAdherence: 1 }]);
    expect(rows.map((r) => [r.key, r.execution?.volumeAdherence ?? null])).toEqual([["b", null], ["a", 1]]);
    expect(V.liftLine(rows[1], String)).toBe("No weights to graph");
    expect(V.liftsToShow(undefined)).toEqual([]);
  });
  test("board rows and a tapped day", () => {
    const summary = {
      weeks: [{ week: 1, plannedSets: 7, loggedSets: 5 }, { week: 2, plannedSets: 7, loggedSets: 0 }],
      days: [{ week: 1, day: 1, name: null, status: "done", performedAt: "2026-12-01", loggedSets: 5, plannedSets: 7 }],
    };
    const rows = V.boardRows(summary);
    expect(rows.map((r) => [r.week, r.days.length, r.loggedSets])).toEqual([[1, 1, 5], [2, 0, 0]]);
    expect(V.dayLine(rows[0].days[0], day)).toEqual({ title: "Week 1, Day 1", text: "Done · 12-01 · 5 of 7 sets" });
  });
});

describe("chart scale", () => {
  test("a flat or empty series still has height, and ticks are round and inside", () => {
    expect(plotRange([]).max).toBeGreaterThan(plotRange([]).min);
    const { min, max } = plotRange([100, 100, null]);
    expect(max).toBeGreaterThan(min);
    const ticks = niceTicks(204, 252);
    expect(ticks).toEqual([220, 240]);
    expect(niceTicks(5, 5)).toEqual([]);
  });
});
