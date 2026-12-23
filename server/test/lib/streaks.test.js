const fs = require("fs");
const path = require("path");

const read = (name) =>
  fs
    .readFileSync(path.join(__dirname, "../../../client/src/lib", name), "utf8")
    .replace(/^import [^;]*;/gm, "")
    .replace(/^export /gm, "");
const { countThisWeek, longestStreak, weekStreak, workoutDay } = new Function(
  `${read("workoutDay.js")}\n${read("profileStats.js")}\nreturn { countThisWeek, longestStreak, weekStreak, workoutDay };`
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

describe("a workout counts for the day it was done", () => {
  const done = (n) => new Date(2026, 11, 23 - n * 7, 18).toISOString();
  test("finished late, or reopened today to fix a set: the old week keeps it", () => {
    const today = now.toISOString();
    const sessions = [0, 1, 2, 3].map((n) => ({ performedAt: done(n), completedAt: today }));
    expect(weekStreak(sessions, now)).toBe(4);
    expect(longestStreak(sessions)).toBe(4);
    expect(countThisWeek(sessions, now)).toBe(1);
  });
  test("never after the finish; without a day of its own the finish counts; unfinished never does", () => {
    expect(workoutDay({ performedAt: done(0), completedAt: done(1) })).toBe(Date.parse(done(1)));
    expect(workoutDay({ completedAt: done(1) })).toBe(Date.parse(done(1)));
    expect(workoutDay({ performedAt: done(1), completedAt: null })).toBeNull();
    expect(workoutDay(null)).toBeNull();
  });
});
