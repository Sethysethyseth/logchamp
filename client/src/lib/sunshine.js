import { useSyncExternalStore } from "react";

/* The sunshine in the corner (SlopSun.jsx), hidden or not. Per device, and
 * per release: the next update's message points at him again, so he is back
 * for it. Profile > "Bring LeBron back" undoes it any time. */

const KEY = "workoutdb-sunshine-hidden";
const EVENT = "workoutdb-sunshine-change";

function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setSunshineHidden(releaseId, hidden) {
  try {
    if (hidden) localStorage.setItem(KEY, releaseId);
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: he stays */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSunshineHidden(releaseId) {
  return useSyncExternalStore(subscribe, read, () => null) === releaseId;
}
