import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { dropSlopDraft } from "../../lib/slopDraft.js";
import { forgetTour, isGhostRoute, loadGhostState, subscribeGhost } from "../../lib/tourGhost.js";
import "../../styles/tour-ghost.css";

/**
 * Off prod only, where the tour never opens by itself: a button on every page
 * to take it from the top as if it had never been opened, so it can be
 * critiqued on a phone from the plain preview link.
 * The caller renders it (WhatsNewGate.jsx) and never does on prod.
 */
export function TourRestart({ userId, releaseId, onRestart }) {
  const { pathname } = useLocation();
  const closedOnce = useSyncExternalStore(subscribeGhost, () => loadGhostState(userId, releaseId) !== null);
  if (!isGhostRoute(pathname)) return null;

  function restart() {
    dropSlopDraft(userId, releaseId);
    forgetTour(userId);
    onRestart();
  }

  return (
    <button type="button" className="tour-restart" onClick={restart}>
      {closedOnce ? "Restart tour" : "Start tour"}
    </button>
  );
}
