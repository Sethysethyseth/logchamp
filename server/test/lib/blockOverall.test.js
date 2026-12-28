const fs = require("fs");
const path = require("path");

/* client/src/lib is ES modules and Jest here loads CommonJS only. */
const { blockOverall, lastYou, peakAhead } = new Function(
  fs.readFileSync(path.join(__dirname, "../../../client/src/lib/blockOverall.js"), "utf8").replace(/^export /gm, "") +
    "\nreturn { blockOverall, lastYou, peakAhead };"
)();

const week = (n, plannedValue, actualValue = null) => ({ week: n, plannedValue, actualValue });
const weeks = [1, 2, 3].map((n) => ({ week: n, plannedSets: 10, loggedSets: 0 }));

describe("the whole block as one line", () => {
  test("every lift counts the same, whatever it weighs", () => {
    const rows = blockOverall({
      weeks,
      lifts: [
        { weeks: [week(1, 300, 300), week(2, 330, 330)] },
        { weeks: [week(1, 20, 20), week(2, 22, 24.2)] },
      ],
    });
    expect(rows[1].plan).toBeCloseTo(10);
    expect(rows[1].you).toBeCloseTo(15.5); // on plan, and 10% over it: 5% over together
  });

  test("a lift not logged yet never drags the line down", () => {
    const rows = blockOverall({
      weeks,
      lifts: [{ weeks: [week(1, 100, 100), week(2, 110, 110)] }, { weeks: [week(1, 100, 100), week(2, 150)] }],
    });
    expect(rows[1].plan).toBeCloseTo(30);
    expect(rows[1].you).toBeCloseTo(30);
    expect(rows[1].partial).toBe("1 of 2 lifts");
  });

  test("the guess starts where your line ends", () => {
    const forecast = { weeks: [2, 3].map((n) => ({ week: n, value: 120, low: 115, high: 125 })) };
    const rows = blockOverall({ weeks, lifts: [{ forecast, weeks: [week(1, 100, 100), week(2, 110, 112), week(3, 120)] }] });
    expect(rows[1].ahead).toBeNull();
    expect(rows[2].ahead).toBeCloseTo(20);
    expect(lastYou(rows).week).toBe(2);
    expect(peakAhead(rows).week).toBe(3);
  });

  test("no planned weight anywhere: no line", () => {
    expect(blockOverall({ weeks, lifts: [{ weeks: [week(1, null, 100)] }] })).toBeNull();
  });
});
