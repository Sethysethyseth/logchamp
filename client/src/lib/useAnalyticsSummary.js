import { useEffect, useState } from "react";
import * as analyticsApi from "../api/analyticsApi.js";
import { loadAnalyticsWeeks, saveAnalyticsWeeks } from "./analyticsRangePref.js";
import { peekAnalytics, peekIndex, putAnalytics, putIndex } from "./analyticsSessionCache.js";
import { localDayRange } from "./dateRange.js";

/**
 * The summary for the picked range. What this session already loaded shows at
 * once and is checked again; the old range stays, dimmed (`busy`), until the
 * new one lands.
 */
export function useAnalyticsSummary(scope) {
  const [weeks, setWeeks] = useState(loadAnalyticsWeeks);
  const [got, setGot] = useState(null);
  const [failed, setFailed] = useState(null);
  const key = `${scope}:${weeks}`;
  const cached = peekAnalytics(weeks, scope);
  const held = got?.key === key ? got : cached ? { key, weeks, scope, summary: cached } : got;

  useEffect(() => {
    let on = true;
    const { from, to } = localDayRange(weeks * 7);
    analyticsApi
      .getSummary({ from, to, scope })
      .then((summary) => {
        if (!on) return;
        putAnalytics(weeks, scope, summary);
        setFailed(null);
        setGot({ key: `${scope}:${weeks}`, weeks, scope, summary });
      })
      .catch((error) => on && setFailed({ key: `${scope}:${weeks}`, error }));
    return () => {
      on = false;
    };
  }, [weeks, scope]);

  const error = failed?.key === key && held?.key !== key ? failed.error : null;
  return {
    summary: held?.summary ?? null,
    shownWeeks: held?.weeks ?? weeks,
    shownScope: held?.scope ?? scope,
    shownKey: held?.key ?? null,
    weeks,
    setWeeks: (n) => {
      saveAnalyticsWeeks(n);
      setWeeks(n);
    },
    busy: Boolean(held) && held.key !== key && !error,
    error,
  };
}

/** Every lift ever logged, or null until it is in (or when it did not come). */
export function useLiftIndex() {
  const [got, setGot] = useState({ exercises: peekIndex(), ready: peekIndex() != null });
  useEffect(() => {
    let on = true;
    analyticsApi
      .getExerciseIndex({ scope: "all" })
      .then((data) => {
        const exercises = Array.isArray(data?.exercises) ? data.exercises : [];
        if (!on) return;
        putIndex(exercises);
        setGot({ exercises, ready: true });
      })
      .catch(() => on && setGot((was) => ({ ...was, ready: true })));
    return () => {
      on = false;
    };
  }, []);
  return got;
}
