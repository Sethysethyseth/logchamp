import { useCallback, useSyncExternalStore } from "react";
import { simNow } from "./demoState.js";

const TICK_MS = 200;

function onTick(cb) {
  const timer = setInterval(cb, TICK_MS);
  document.addEventListener("visibilitychange", cb);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", cb);
  };
}
/* Rounded up, so a render never sits before the tap that caused it. */
const realNow = () => Math.ceil(Date.now() / TICK_MS) * TICK_MS;

/** The demo's time, redrawn a few times a second. The time is read, never counted. */
export function useSimNow(clock) {
  return simNow(clock, useSyncExternalStore(onTick, realNow));
}

function onResize(cb) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

export function useWindowHeight() {
  return useSyncExternalStore(onResize, () => window.innerHeight);
}

export function useMedia(query) {
  const subscribe = useCallback(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
