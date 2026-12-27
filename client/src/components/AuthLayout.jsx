import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useArenaView } from "../lib/arenaPref.js";
import { LoginCity } from "./arena/LoginCity.jsx";
import { LoadingState } from "./LoadingState.jsx";
import "./motion/crown-play.css";
import { takeLoaderCrown, useCrownInPlay } from "./motion/crownIntroStore.js";
import { PixelCrown } from "./motion/PixelCrown.jsx";
import { useCrownThrow } from "./motion/useCrownThrow.js";
import wordmarkWhite from "../assets/brand/wordmark_white.png";

/* The crown inside the 1024 x 231 wordmark art: centre and width. */
const CROWN_CX = 488 / 1024;
const CROWN_CY = 41 / 231;
const CROWN_W = 100 / 1024;
const TAGLINE = "Log your shit dog";
const nothing = () => {};

/**
 * The auth screens. Opened directly (a tab restored on /login) while the
 * server is still waking, they wait on the crown loader like every other
 * page: the form cannot work yet. The connector hand-off has its own wait.
 * Arena look: the form stands in front of the city (LoginCity). Classic, and
 * the connector hand-off: the wordmark over the form.
 */
export function AuthLayout() {
  const { authLoading } = useAuth();
  const { pathname } = useLocation();
  const crownInPlay = useCrownInPlay();
  const city = useArenaView() && !pathname.startsWith("/connector");
  const wait = (authLoading || crownInPlay) && !pathname.startsWith("/connector");
  /* One empty commit between loader and form: the loader stamps its crown as
     it leaves, and the form's crown reads that stamp as it mounts. */
  const [open, setOpen] = useState(!wait);
  useEffect(() => {
    if (wait) return undefined;
    const timer = setTimeout(() => setOpen(true), 0);
    return () => clearTimeout(timer);
  }, [wait]);

  if (open) return city ? <LoginCity tagline={TAGLINE} /> : <AuthShell />;
  if (!wait) return null;
  return (
    <div className="app">
      <main className="container main">
        <LoadingState
          tone="page"
          label="Loading session…"
          slowLabel="Taking longer than usual…"
        />
      </main>
    </div>
  );
}

function AuthShell() {
  const markRef = useRef(null);
  const [from] = useState(takeLoaderCrown);
  const handoff = Boolean(from);
  const crownRef = useCrownThrow(true, { onPlay: nothing });

  /* Arriving straight from the full-page wait: the big spinning crown does
     not vanish - this screen's crown starts where it was and shrinks home. */
  useLayoutEffect(() => {
    const mark = markRef.current;
    if (!from || !mark) return;
    const r = mark.getBoundingClientRect();
    if (!r.width) return;
    mark.style.setProperty("--crown-dx", `${from.x - (r.left + r.width * CROWN_CX)}px`);
    mark.style.setProperty("--crown-dy", `${from.y - (r.top + r.height * CROWN_CY)}px`);
    mark.style.setProperty("--crown-scale", String(from.w / (r.width * CROWN_W)));
  }, [from]);

  /* Once the arrival has played, later forms (Login <-> Register) come in
     without the arrival's stagger delay. */
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setArrived(true), 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="auth-page auth-shell">
      <div className="auth-card-wrap" data-arrived={arrived ? "" : undefined}>
        <div className={`wordmark${handoff ? " wordmark--handoff" : ""}`} ref={markRef}>
          <img src={wordmarkWhite} alt="LogChamp" />
          <span ref={crownRef} className="wordmark__crown" data-throw="" aria-hidden="true">
            <PixelCrown />
          </span>
          {handoff ? (
            <span className="crown-sparks" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : null}
        </div>
        <p className="muted small auth-tagline">{TAGLINE}</p>
        <Outlet />
      </div>
    </div>
  );
}
