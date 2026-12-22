import { useSyncExternalStore } from "react";

/* Arena view: the full view. In memory only - a reload always lands on the
 * page. Scrolling up past the top of a page opens it, scrolling down ends it
 * (ArenaStage.jsx, bindSwipe); so does the nav. Swiping between tabs keeps it. */

const EVENT = "workoutdb-arena-tour-change";

let on = false;

export function readArenaTour() {
  return on;
}

export function setArenaTour(next) {
  const value = Boolean(next);
  if (value === on) return;
  on = value;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange) {
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
  };
}

export function useArenaTour() {
  return useSyncExternalStore(subscribe, readArenaTour, () => false);
}
