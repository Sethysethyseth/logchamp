const { buildLiftForecast } = require("../../src/analytics/blockForecast");

function series(planned, actual) {
  const n = Math.max(planned.length, actual.length);
  return Array.from({ length: n }, (_, i) => ({
    week: i + 1,
    actual: actual[i] ?? null,
    planned: planned[i] ?? null,
  }));
}

function forecast(planned, actual, currentWeek, ended = false) {
  return buildLiftForecast({ weeks: series(planned, actual), currentWeek, ended });
}

describe("buildLiftForecast", () => {
  test("plan method: pace, status, weeks, ranges and peak", () => {
    const out = forecast([100, 102, 104, 106], [101, 103.02, null, null], 2);
    expect(out.pace).toBe(1);
    expect(out.status).toBe("on");
    expect(out.reason).toBeNull();
    const week4 = { week: 4, value: 107.06, low: 104.03, high: 110.09, planned: 106 };
    expect(out.forecast).toEqual({
      method: "plan",
      weeks: [
        { week: 3, value: 105.04, low: 102.94, high: 107.14, planned: 104 },
        week4,
      ],
      peak: week4,
    });
  });

  test("a week still being trained is judged on the days behind you", () => {
    // Week 2's light day is done as planned (80 of 80); its heavy day (102) is to come.
    const weeks = series([100, 102, 104], [100, 80, null]);
    const partial = buildLiftForecast({ weeks, currentWeek: 2 });
    expect(partial.status).toBe("behind");
    weeks[1].soFar = { actual: 80, planned: 80 };
    const out = buildLiftForecast({ weeks, currentWeek: 2 });
    expect(out).toMatchObject({ pace: 0, status: "on", accuracy: null, predicted: {} });
    expect(out.forecast.weeks).toMatchObject([{ week: 3, value: 104 }]);
    // Nothing finished in it yet: no opinion from that week.
    weeks[1].soFar = { actual: null, planned: null };
    expect(buildLiftForecast({ weeks, currentWeek: 2 })).toMatchObject({ pace: 0, status: "on" });
  });

  test("deload: the peak is the heavy week, not the last", () => {
    const out = forecast([100, 105, 110, 80], [100, 105], 2);
    expect(out.forecast.weeks[1]).toMatchObject({ week: 4, value: 80 });
    expect(out.forecast.peak).toMatchObject({ week: 3, value: 110 });
  });

  test("trend method with no plan", () => {
    const out = forecast([null, null, null, null, null], [100, 102, 104], 3);
    expect(out.pace).toBeNull();
    expect(out.status).toBeNull();
    expect(out.forecast.method).toBe("trend");
    expect(out.forecast.weeks).toEqual([
      { week: 4, value: 106, low: 103.88, high: 108.12, planned: null },
      { week: 5, value: 108, low: 104.95, high: 111.05, planned: null },
    ]);
  });

  test("trend slope is clamped to 2.5 percent of the last actual", () => {
    // Slope 5 (not 50): intercept median(95, 140, 185) = 140; week 4 = 160.
    const out = forecast([null, null, null, null], [100, 150, 200], 3);
    expect(out.forecast.weeks[0].value).toBe(160);
    // Spread is large, so the band is capped at 15 percent.
    expect(out.forecast.weeks[0]).toMatchObject({ low: 136, high: 184 });
  });

  test("predicted uses earlier weeks only", () => {
    const out = forecast([100, 100, 100, 100], [100, 100, 103, 100], 4);
    expect(Object.keys(out.predicted)).toEqual(["3", "4"]);
    expect(out.predicted[3]).toEqual({ value: 100, low: 98, high: 102 });
    expect(out.accuracy).toEqual({ calls: 2, inRange: 1, meanErrorPct: 1.5 });
  });

  test("one pair only: needs data, status still set", () => {
    const out = forecast([100, 102, 104], [105], 1);
    expect(out.forecast).toBeNull();
    expect(out.reason).toBe("needs-data");
    expect(out.status).toBe("ahead");
    expect(out.pace).toBe(5);
    expect(out.accuracy).toBeNull();
    expect(out.predicted).toEqual({});
  });

  test("exactly 2 percent either way is on; more is ahead or behind", () => {
    expect(forecast([100], [102], 1).status).toBe("on");
    expect(forecast([100], [98], 1).status).toBe("on");
    expect(forecast([100], [97], 1).status).toBe("behind");
  });

  test("ended: no forecast, but pace, predicted and accuracy are computed", () => {
    const out = forecast([100, 100, 100, 100], [100, 100, 100], 3, true);
    expect(out.forecast).toBeNull();
    expect(out.reason).toBe("ended");
    expect(out.pace).toBe(0);
    expect(out.accuracy.calls).toBe(1);
  });

  test("no weeks left is complete", () => {
    expect(forecast([100, 100], [100, 100], 2).reason).toBe("complete");
  });

  test("zero and negative values count as null", () => {
    const out = forecast([0, -5, 100], [0, -1, null], 1);
    expect(out.pace).toBeNull();
    expect(out.reason).toBe("needs-data");
    expect(out.accuracy).toBeNull();
  });
});
