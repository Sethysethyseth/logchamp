import assert from "node:assert/strict";
import { test } from "node:test";
import { SURE, understand } from "../www/understand.js";

const today = {
  on: "deadlift",
  lifts: [
    { name: "deadlift", last: 315, lastReps: 3 },
    { name: "bench press", last: 185, lastReps: 8 },
    { name: "leg press", last: 610, lastReps: 5 },
    { name: "face pull", last: 70, lastReps: 14 },
  ],
};
const got = (heard, on = today.on) => {
  const s = understand(heard, { ...today, on });
  return s && [s.lift, s.weight, s.reps, s.rpe];
};

for (const [heard, want, on] of [
  ["deadlift 315 for 2 rpe 8", ["deadlift", 315, 2, 8]],
  ["315 2 8", ["deadlift", 315, 2, 8]],
  ["three fifteen two eight", ["deadlift", 315, 2, 8]],
  ["3, 15, 2, 8.", ["deadlift", 315, 2, 8]],
  // Written down wrong by real listeners in the Dec 31 tests:
  ["Refifting to 8", ["deadlift", 315, 2, 8]],
  ["It's lived 315 for 2R PE8.", ["deadlift", 315, 2, 8]],
  ["Pinch press 1 85 freeze", ["bench press", 185, 8, null]],
  ["61559", ["leg press", 615, 5, 9], "leg press"],
  ["Face bowl 72.5 times 14, that's 7.", ["face pull", 72.5, 14, 7]],
]) test(`"${heard}"`, () => assert.deepEqual(got(heard, on), want));

test("a named lift wins over the one you are on", () => assert.equal(got("bench press 185 for 8")[0], "bench press"));
test("clear words are sure, mush is not", () => {
  assert.ok(understand("deadlift 315 for 2 rpe 8", today).sure >= SURE);
  assert.ok(understand("Re-E1528", today).sure < SURE);
});
test("nothing heard is nothing", () => {
  assert.equal(understand("", today), null);
  assert.equal(understand([], today), null);
  assert.equal(understand("...", today), null);
});
test("a long ramble does not hang the phone", () => {
  const before = Date.now();
  understand("so yeah I think that was 315 for 2 maybe 8 or 9.5 who knows 1234567 1.2.3.4.5.6 man", today);
  assert.ok(Date.now() - before < 5000);
});
