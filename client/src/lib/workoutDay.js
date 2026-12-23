/**
 * The day a finished workout counts for, in ms, or null when it is not
 * finished: the day it was done, not the moment Finish was tapped. Logging
 * last week's workout late, or reopening an old one to fix a set, stamps
 * `completedAt` today; Analytics has always gone by `performedAt`. Never later
 * than the finish.
 */
export function workoutDay(session) {
  const finished = new Date(session?.completedAt || NaN).getTime();
  if (Number.isNaN(finished)) return null;
  const done = new Date(session.performedAt || NaN).getTime();
  return Number.isNaN(done) ? finished : Math.min(done, finished);
}
