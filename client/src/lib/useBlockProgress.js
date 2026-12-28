import { useCallback, useEffect, useState } from "react";
import * as analyticsApi from "../api/analyticsApi.js";
import { peekAnalytics, peekRuns, putAnalytics, putRuns } from "./analyticsSessionCache.js";
import { sortRuns } from "./blockView.js";

const RUN = "run";

/**
 * The runs you have trained, and how one of them went against its plan.
 * `asked`: the run in the address, or null for the newest; one that is gone or
 * not yours calls `onGone` and the newest shows instead. What this session
 * already loaded shows at once and is checked again.
 */
export function useBlockProgress(asked, onGone) {
  const [runs, setRuns] = useState(peekRuns);
  const [got, setGot] = useState(null); // { id, summary }
  const [failed, setFailed] = useState(null); // { id, error }
  const [again, setAgain] = useState(0);
  const id = asked ?? (runs?.[0] ? String(runs[0].id) : null);

  useEffect(() => {
    let on = true;
    analyticsApi
      .getBlockRuns()
      .then((data) => {
        if (!on) return;
        const next = sortRuns(data?.runs);
        putRuns(next);
        setRuns(next);
        setFailed((was) => (was?.id === null ? null : was));
      })
      .catch((error) => on && peekRuns() == null && setFailed({ id: null, error }));
    return () => {
      on = false;
    };
  }, [again]);

  useEffect(() => {
    if (id == null) return undefined;
    let on = true;
    analyticsApi
      .getBlockRunSummary(id)
      .then((summary) => {
        if (!on) return;
        putAnalytics(id, RUN, summary);
        setFailed(null);
        setGot({ id, summary });
      })
      .catch((error) => {
        if (!on) return;
        if (asked != null && (error?.status === 404 || error?.status === 400)) onGone();
        else setFailed({ id, error });
      });
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onGone only writes the address
  }, [id, again]);

  const cached = id == null ? null : peekAnalytics(id, RUN);
  const fresh = got?.id === id ? got.summary : cached;
  return {
    runs: runs ?? [],
    /** Null while it loads, or when there is no run at all (`none`). */
    summary: fresh ?? got?.summary ?? null,
    busy: Boolean(!fresh && got && !failed),
    none: runs != null && id == null,
    error: failed && !fresh ? failed.error : null,
    retry: useCallback(() => {
      setFailed(null);
      setAgain((n) => n + 1);
    }, []),
  };
}
