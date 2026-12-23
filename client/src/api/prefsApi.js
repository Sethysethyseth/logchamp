import { http } from "./http.js";

/** What the account knows: { weightUnit: "lb"|"kg"|null, timeZone: string|null } */
export function getPrefs() {
  return http("/prefs");
}

export function updatePrefs(patch) {
  return http("/prefs", { method: "PATCH", body: patch });
}
