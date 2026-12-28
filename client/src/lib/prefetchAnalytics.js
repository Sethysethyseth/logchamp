import * as analyticsApi from "../api/analyticsApi.js";
import { loadAnalyticsWeeks } from "./analyticsRangePref.js";
import { loadAnalyticsScope } from "./analyticsScopePref.js";
import { peekAnalytics, peekIndex, peekRuns, putAnalytics, putIndex, putRuns } from "./analyticsSessionCache.js";
import { sortRuns } from "./blockView.js";
import { localDayRange } from "./dateRange.js";

/**
 * Fetch what Analytics opens on, ahead of the first visit, so the page has its
 * numbers when it arrives. `current()` false = whoever asked is gone: drop it.
 */
export async function prefetchAnalytics(current) {
  const weeks = loadAnalyticsWeeks();
  const scope = loadAnalyticsScope() ?? "all";
  const jobs = [];
  if (peekRuns() == null) {
    jobs.push(analyticsApi.getBlockRuns().then((data) => current() && peekRuns() == null && putRuns(sortRuns(data?.runs))));
  }
  if (peekIndex() == null) {
    jobs.push(
      analyticsApi
        .getExerciseIndex({ scope: "all" })
        .then((data) => current() && peekIndex() == null && putIndex(data?.exercises ?? []))
    );
  }
  if (peekAnalytics(weeks, scope) == null) {
    const { from, to } = localDayRange(weeks * 7);
    jobs.push(
      analyticsApi.getSummary({ from, to, scope }).then((data) => {
        if (current() && peekAnalytics(weeks, scope) == null) putAnalytics(weeks, scope, data);
      })
    );
  }
  await Promise.allSettled(jobs); // a miss only means the page loads for itself
}
