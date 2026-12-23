const fs = require("fs");
const path = require("path");

const { longestStreak, weekStreak } = new Function(
  `${fs.readFileSync(path.join(__dirname, "../../../client/src/lib/profileStats.js"), "utf8").replace(/^export /gm, "")}\nreturn { longestStreak, weekStreak };`
)();

/* A finished workout on the Wednesday `n` weeks before Dec 23, 2026. */
const ago = (n) => ({ completedAt: new Date(2026, 11, 23 - n * 7, 18).toISOString() });
const now = new Date(2026, 11, 23, 20);

describe("longestStreak", () => {
  test("nothing yet", () => {
    expect([undefined, null, [], [{ completedAt: null }], [{ completedAt: "no" }]].map(longestStreak)).toEqual([0, 0, 0, 0, 0]);
  });
  test("a missed week ends the streak and keeps the longest", () => {
    const sessions = [0, 1, 3, 4, 5, 6, 9].map(ago);
    expect(weekStreak(sessions, now)).toBe(2);
    expect(longestStreak(sessions)).toBe(4);
    expect(longestStreak([...sessions].reverse())).toBe(4);
  });
  test("two workouts in a week count once, and a run crosses the clock change and New Year", () => {
    expect(longestStreak([ago(0), ago(0), ago(1)])).toBe(2);
    expect(longestStreak(Array.from({ length: 60 }, (_, i) => ago(i)))).toBe(60);
  });
});
