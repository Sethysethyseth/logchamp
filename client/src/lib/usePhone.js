import { useSyncExternalStore } from "react";

const PHONE = "(max-width: 719.98px) and (min-height: 520px)"; // not a phone on its side: no room under the arena
const subscribe = (onChange) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const isPhone = () => window.matchMedia(PHONE).matches;

/** A phone held upright: where a tab opens on its glance. */
export const usePhone = () => useSyncExternalStore(subscribe, isPhone, () => false);
