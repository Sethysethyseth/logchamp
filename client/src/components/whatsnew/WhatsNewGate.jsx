import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { LATEST_RELEASE } from "../../data/whatsNew.js";
import { loadLastSeenRelease, saveLastSeenRelease } from "../../lib/whatsNewStorage.js";
import { sendLeftoverSlop } from "../../lib/slopDraft.js";
import { isProdEnv } from "../../lib/appEnv.js";
import { useCrownInPlay } from "../motion/crownIntroStore.js";
import { WhatsNewModal } from "./WhatsNewModal.jsx";
import { WhatsNewTour } from "./WhatsNewTour.jsx";

/**
 * Shows What's New once per device per release: only in prod (never staging
 * or local dev), only when logged in, and only while the latest release id
 * differs from the stored last-seen id. A release with a `tour` opens as the
 * tap-through, any other as the bullet list. Closing it, by any way out, marks
 * the release seen. It waits for a loader crown still in someone's hand.
 * Scores an earlier tour could not send go out from here, unless the tour is
 * about to open and pick them up itself.
 */
export function WhatsNewGate() {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const userId = currentUser?.id;
  const crownInPlay = useCrownInPlay();
  const [lastSeen, setLastSeen] = useState(() => loadLastSeenRelease());

  const due = isProdEnv() && Boolean(LATEST_RELEASE) && lastSeen !== LATEST_RELEASE.id;
  useEffect(() => {
    if (userId && !due) sendLeftoverSlop(userId, theme);
  }, [userId, due]); // eslint-disable-line react-hooks/exhaustive-deps -- not again on a theme change

  if (!due || !currentUser || crownInPlay) return null;

  const dismiss = () => {
    saveLastSeenRelease(LATEST_RELEASE.id);
    setLastSeen(LATEST_RELEASE.id);
  };

  if (LATEST_RELEASE.tour) return <WhatsNewTour release={LATEST_RELEASE} onClose={dismiss} />;
  return <WhatsNewModal release={LATEST_RELEASE} onDismiss={dismiss} />;
}
