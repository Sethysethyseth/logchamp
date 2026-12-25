import { useSyncExternalStore } from "react";
import { loadGhostState, subscribeGhost } from "./tourGhost.js";

/** True while this account's ghost is out for this release. */
export function useTourHaunted(userId, releaseId) {
  return useSyncExternalStore(subscribeGhost, () => loadGhostState(userId, releaseId) === "haunted");
}
