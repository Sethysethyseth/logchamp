import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { LATEST_RELEASE } from "../../data/whatsNew.js";
import { loadLastSeenRelease, saveLastSeenRelease } from "../../lib/whatsNewStorage.js";
import { sendLeftoverSlop } from "../../lib/slopDraft.js";
import { isProdEnv } from "../../lib/appEnv.js";
import { setWhatsNewTour, useWhatsNewTour } from "../../lib/whatsNewTour.js";
import { useCrownInPlay } from "../motion/crownIntroStore.js";
import { SlopSun } from "./SlopSun.jsx";
import { UpdateHello } from "./UpdateHello.jsx";
import { WhatsNewModal } from "./WhatsNewModal.jsx";

/* Never over someone who is lifting. */
const LOGGING = /^\/(log-workout|sessions\/.+)/;

/**
 * Shows What's New once per device per release: only in prod (never staging
 * or local dev), only when logged in, and only while the latest release id
 * differs from the stored last-seen id. A release with a `hello` opens with
 * that message above the bullets (UpdateHello.jsx), any other as the bullets. Closing it, by any way out, marks the release seen. It waits for a
 * loader crown still in someone's hand, and for a workout page to be left. The
 * card also opens when the What's New page asks (lib/whatsNewTour.js), on any
 * environment.
 * With a `hello`, the sunshine is on every page, on any environment: press it
 * for the slop meter (SlopSun.jsx). It took the place of the tour, its ghost
 * and its restart button (Seth, Dec 26); those files are not used any more.
 * Scores that could not be sent earlier go out from here.
 */
export function WhatsNewGate() {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const userId = currentUser?.id;
  const crownInPlay = useCrownInPlay();
  const { pathname } = useLocation();
  const helloOpen = useWhatsNewTour();
  const [calling, setCalling] = useState(false);
  const [lastSeen, setLastSeen] = useState(() => loadLastSeenRelease());

  const due = isProdEnv() && Boolean(LATEST_RELEASE) && lastSeen !== LATEST_RELEASE.id;
  useEffect(() => {
    if (userId) sendLeftoverSlop(userId, theme);
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps -- not again on a theme change

  const popUp = due && Boolean(userId) && !crownInPlay && !LOGGING.test(pathname);
  const hasHello = Boolean(LATEST_RELEASE?.hello);
  useEffect(() => {
    if (popUp && hasHello) setWhatsNewTour(true);
  }, [popUp, hasHello]);
  useEffect(() => {
    if (!userId) setWhatsNewTour(false);
  }, [userId]);

  if (!currentUser) return null;

  const dismiss = () => {
    setWhatsNewTour(false);
    setCalling(true);
    if (!isProdEnv()) return;
    saveLastSeenRelease(LATEST_RELEASE.id);
    setLastSeen(LATEST_RELEASE.id);
  };

  if (hasHello) {
    if (crownInPlay) return null;
    return (
      <>
        <SlopSun key={userId} userId={userId} releaseId={LATEST_RELEASE.id} calling={calling} onAnswer={() => setCalling(false)} />
        {helloOpen ? <UpdateHello release={LATEST_RELEASE} onClose={dismiss} /> : null}
      </>
    );
  }
  return popUp ? <WhatsNewModal release={LATEST_RELEASE} onDismiss={dismiss} /> : null;
}
