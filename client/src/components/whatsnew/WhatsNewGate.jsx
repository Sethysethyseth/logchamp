import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { LATEST_RELEASE } from "../../data/whatsNew.js";
import { loadLastSeenRelease, saveLastSeenRelease } from "../../lib/whatsNewStorage.js";
import { sendLeftoverSlop } from "../../lib/slopDraft.js";
import { isProdEnv } from "../../lib/appEnv.js";
import { recordTourClosed } from "../../lib/tourGhost.js";
import { useTourHaunted } from "../../lib/useTourHaunted.js";
import { setWhatsNewTour, useWhatsNewTour } from "../../lib/whatsNewTour.js";
import { useCrownInPlay } from "../motion/crownIntroStore.js";
import { TourGhost } from "./TourGhost.jsx";
import { TourRestart } from "./TourRestart.jsx";
import { WhatsNewModal } from "./WhatsNewModal.jsx";
import { WhatsNewTour } from "./WhatsNewTour.jsx";

/* Never over someone who is lifting. */
const LOGGING = /^\/(log-workout|sessions\/.+)/;

/**
 * Shows What's New once per device per release: only in prod (never staging
 * or local dev), only when logged in, and only while the latest release id
 * differs from the stored last-seen id. A release with a `tour` opens as the
 * walk through the app, any other as the bullet list. Closing it, by any way
 * out, marks the release seen. It waits for a loader crown still in someone's
 * hand, and for a workout page to be left. This is also where the tour lives
 * when something else asks for it (lib/whatsNewTour.js), on any environment.
 * Bail on the tour without helping and a ghost stays in the corner, the way
 * back in (TourGhost.jsx).
 * Off prod a "Restart tour" button follows any close (TourRestart.jsx).
 * Scores an earlier tour could not send go out from here, unless the tour is
 * about to open and pick them up itself.
 */
export function WhatsNewGate() {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const userId = currentUser?.id;
  const crownInPlay = useCrownInPlay();
  const { pathname } = useLocation();
  const touring = useWhatsNewTour();
  const haunted = useTourHaunted(userId, LATEST_RELEASE?.id);
  const [lastSeen, setLastSeen] = useState(() => loadLastSeenRelease());

  const due = isProdEnv() && Boolean(LATEST_RELEASE) && lastSeen !== LATEST_RELEASE.id;
  useEffect(() => {
    if (userId && !due) sendLeftoverSlop(userId, theme);
  }, [userId, due]); // eslint-disable-line react-hooks/exhaustive-deps -- not again on a theme change

  const popUp = due && Boolean(userId) && !crownInPlay && !LOGGING.test(pathname);
  const hasTour = Boolean(LATEST_RELEASE?.tour);
  useEffect(() => {
    if (popUp && hasTour) setWhatsNewTour(true);
  }, [popUp, hasTour]);
  useEffect(() => {
    if (!userId) setWhatsNewTour(false);
  }, [userId]);

  if (!currentUser) return null;

  const dismiss = (helped) => {
    setWhatsNewTour(false);
    if (hasTour) recordTourClosed(userId, LATEST_RELEASE.id, helped, isProdEnv());
    if (!isProdEnv()) return;
    saveLastSeenRelease(LATEST_RELEASE.id);
    setLastSeen(LATEST_RELEASE.id);
  };

  if (hasTour) {
    if (touring) return <WhatsNewTour release={LATEST_RELEASE} onClose={dismiss} />;
    if (popUp || crownInPlay) return null;
    const open = () => setWhatsNewTour(true);
    return (
      <>
        {haunted ? <TourGhost onOpen={open} /> : null}
        {isProdEnv() ? null : <TourRestart userId={userId} releaseId={LATEST_RELEASE.id} onRestart={open} />}
      </>
    );
  }
  return popUp ? <WhatsNewModal release={LATEST_RELEASE} onDismiss={dismiss} /> : null;
}
