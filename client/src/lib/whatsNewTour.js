import { useSyncExternalStore } from "react";

/* The What's New tour, open or not. In memory only: a reload ends it. The
 * tour changes page as it goes, so WhatsNewGate (in Layout) is its one host;
 * the pop-up, the What's New page and the corner ghost only ask for it here. */

const EVENT = "workoutdb-whats-new-tour-change";

let on = false;

export function setWhatsNewTour(next) {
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

const read = () => on;

export function useWhatsNewTour() {
  return useSyncExternalStore(subscribe, read, () => false);
}
