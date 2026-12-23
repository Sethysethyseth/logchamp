import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useActiveSession } from "../../context/ActiveSessionContext.jsx";
import { prefetchAnalytics } from "../../lib/prefetchAnalytics.js";
import { keepTabPicture, tabPicture } from "../../lib/tabPictures.js";
import { tabIndexOf } from "../../lib/tabSwipe.js";
import { MyTemplatesPage } from "../../pages/MyTemplatesPage.jsx";
import { ProfilePage } from "../../pages/ProfilePage.jsx";
import { SessionsPage } from "../../pages/SessionsPage.jsx";

/**
 * The first swipe to a tab shows its page too: once the app has settled, each
 * tab nobody has opened yet is drawn once, unseen and one at a time, and its
 * picture kept (lib/tabPictures.js). Analytics only gets its numbers fetched:
 * its page drives the arena, and its first visit has an entrance of its own.
 */
const PAGES = [
  ["/sessions", SessionsPage],
  ["/templates", MyTemplatesPage],
  ["/profile", ProfilePage],
];
const SETTLE_MS = 1500;
const GAP_MS = 400;
const DRAWN_MS = 350; // the lift icons draw a few a frame
const GIVE_UP_MS = 8000;

const whenIdle = (fn) =>
  window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 200);
const cancelIdle = (id) => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));

export function TabWarm({ pathname }) {
  const userId = useAuth().currentUser?.id;
  const { activeSession, lastRefreshAt } = useActiveSession();
  const [path, setPath] = useState(null);
  const [turn, setTurn] = useState(0);
  const tried = useRef(new Set());
  const hostRef = useRef(null);
  // Never while someone is training, and not before the workouts are in.
  const ready = Boolean(userId && lastRefreshAt && !activeSession && tabIndexOf(pathname) !== -1);

  useEffect(() => {
    tried.current = new Set();
  }, [userId]);

  useEffect(() => {
    if (!ready) return undefined;
    let here = true;
    const timer = window.setTimeout(() => void prefetchAnalytics(() => here), SETTLE_MS / 2);
    return () => {
      here = false;
      window.clearTimeout(timer);
    };
  }, [ready, userId]);

  useEffect(() => {
    if (!ready) return undefined;
    const next = PAGES.find(([to]) => to !== pathname && !tabPicture(to) && !tried.current.has(to));
    if (!next) return undefined;
    let idle = 0;
    const timer = window.setTimeout(
      () => {
        idle = whenIdle(() => {
          if (document.hidden || document.documentElement.dataset.tabSwipe != null) setTurn((n) => n + 1);
          else setPath(next[0]);
        });
      },
      tried.current.size ? GAP_MS : SETTLE_MS
    );
    return () => {
      window.clearTimeout(timer);
      if (idle) cancelIdle(idle);
      setPath(null);
    };
  }, [ready, pathname, userId, turn]);

  useEffect(() => {
    if (!path) return undefined;
    const began = performance.now();
    let timer = 0;
    const look = () => {
      const host = hostRef.current;
      const waiting = !host || host.querySelector(".skeleton, .skeleton__block");
      if (waiting && performance.now() - began < GIVE_UP_MS) {
        timer = window.setTimeout(look, 120);
        return;
      }
      timer = window.setTimeout(() => {
        keepTabPicture(path, hostRef.current);
        tried.current.add(path);
        setTurn((n) => n + 1);
      }, DRAWN_MS);
    };
    timer = window.setTimeout(look, 60);
    return () => window.clearTimeout(timer);
  }, [path]);

  const Page = PAGES.find(([to]) => to === path)?.[1];
  if (!Page || path === pathname) return null;
  return (
    <div className="mx-tab-warm" aria-hidden="true" inert>
      <div className="container main">
        <div ref={hostRef}>
          <Page />
        </div>
      </div>
    </div>
  );
}
