import { useSyncExternalStore } from "react";

/* Arena view: the full view. In memory only - a reload always lands on the
 * page. Scrolling up past the top of a page opens it, scrolling down ends it
 * (ArenaStage.jsx, bindSwipe); so does the nav. Swiping between tabs keeps it.
 * While it is held (the What's New stop about the arena) none of those end it:
 * a scroll would leave that card talking about a room that is gone. */

const EVENT = "workoutdb-arena-tour-change";

let on = false;
let held = false;

export function readArenaTour() {
  return on;
}

export function arenaTourHeld() {
  return held;
}

/** Open the full view and keep it open, or let go of it and close it. */
export function holdArenaTour(next) {
  held = Boolean(next);
  setArenaTour(held);
}

export function setArenaTour(next) {
  const value = held || Boolean(next);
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
