import { getPrefs, updatePrefs } from "../api/prefsApi.js";
import { chosenWeightUnit, saveWeightUnit } from "./weightUnitPref.js";

/* Set while a unit picked here has not reached the account yet, so the next
   sync sends it instead of putting the old one back. */
const UNSENT_KEY = "workoutdb-weight-unit-unsent";

const toAccount = (unit) => (unit === "kg" ? "kg" : "lb");
const toDevice = (unit) => (unit === "kg" ? "kg" : "lbs");

function unsent() {
  try {
    return localStorage.getItem(UNSENT_KEY) === "1";
  } catch {
    return false;
  }
}

function setUnsent(on) {
  try {
    if (on) localStorage.setItem(UNSENT_KEY, "1");
    else localStorage.removeItem(UNSENT_KEY);
  } catch {
    /* private mode */
  }
}

/**
 * What to send to the account and what to change here. The account's unit wins,
 * unless one was picked here that it has not heard about. The time zone is
 * always this device's: it says where the person is now.
 */
export function reconcilePrefs({ account, chosen, pending, timeZone }) {
  const patch = {};
  let adopt = null;
  if (chosen && (pending || !account.weightUnit)) {
    if (toAccount(chosen) !== account.weightUnit) patch.weightUnit = toAccount(chosen);
  } else if (account.weightUnit && toDevice(account.weightUnit) !== chosen) {
    adopt = toDevice(account.weightUnit);
  }
  if (timeZone && timeZone !== account.timeZone) patch.timeZone = timeZone;
  return { patch, adopt };
}

/** Runs once per sign-in. Resolves true when the unit shown here changed. */
export async function syncAccountPrefs() {
  const { prefs: account } = await getPrefs();
  const chosen = chosenWeightUnit();
  const { patch, adopt } = reconcilePrefs({
    account,
    chosen,
    pending: unsent(),
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  if (adopt) saveWeightUnit(adopt);
  if (Object.keys(patch).length) await updatePrefs(patch);
  if (chosenWeightUnit() === (adopt ?? chosen)) setUnsent(false); // else picked again meanwhile
  return Boolean(adopt);
}

/** A unit the user just picked. Kept for the next sync when it cannot be sent now. */
export async function sendWeightUnit(unit) {
  setUnsent(true);
  try {
    await updatePrefs({ weightUnit: toAccount(unit) });
    if (chosenWeightUnit() === unit) setUnsent(false);
  } catch {
    /* offline or signed out: still marked unsent */
  }
}
