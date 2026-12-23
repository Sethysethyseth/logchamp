/**
 * The gear drawn for a lift, custom exercises included.
 *
 * `gearFor` only reads the name, which is all a catalog lift needs. For your own
 * exercises the server also says which known lift each is most like, so
 * "eagle row" stands on a cable row, and a gear you picked yourself wins. Loaded once per sign-in and after a change;
 * until then, or if it fails, the name decides.
 */
import { useSyncExternalStore } from "react";
import { listCustomExercises } from "../api/exerciseApi.js";
import { customGearFor, gearFor } from "./liftGear.js";

const keyOf = (name) => String(name ?? "").trim().toLowerCase();

let own = new Map(); // lowercased name -> gear
let asked = 0;
const listeners = new Set();

function set(next) {
  own = next;
  for (const fn of listeners) fn();
}

export async function loadCustomGear() {
  const mine = ++asked;
  try {
    const { userExercises } = await listCustomExercises();
    if (mine === asked) set(new Map((userExercises ?? []).map((x) => [keyOf(x.name), x.gear ?? customGearFor(x)])));
  } catch {
    // Only the picture depends on it.
  }
}

/** On sign-out: the next person's exercises are not yours. */
export function clearCustomGear() {
  asked += 1;
  if (own.size) set(new Map());
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** The gear for a lift by name; redraws when your own exercises load or change. */
export function useGear(name) {
  return useSyncExternalStore(subscribe, () => own.get(keyOf(name)) ?? gearFor(name));
}
