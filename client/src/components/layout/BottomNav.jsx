import { useRef, useState, useSyncExternalStore } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useArenaView } from "../../lib/arenaPref.js";
import { useGuardedNav } from "../../lib/useGuardedNav.js";
import { SlidingIndicator } from "../motion/SlidingIndicator.jsx";
import { NAV_SECTIONS, sectionIndexOf } from "../motion/navOrder.js";
import { useActiveSession } from "../../context/ActiveSessionContext.jsx";
import { getHiddenWorkoutBarId, subscribeHiddenWorkoutBar } from "../../lib/workoutBarHidden.js";

const ICONS = {
  home: (
    <>
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 9.6V20h13V9.6" />
    </>
  ),
  analytics: (
    <>
      <path d="M5 20v-7" />
      <path d="M10 20V7" />
      <path d="M15 20v-4" />
      <path d="M20 20V4" />
    </>
  ),
  blocks: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
      <path d="M8 3.5v4" />
      <path d="M16 3.5v4" />
      <path d="M8 11.5h2" />
      <path d="M14 11.5h2" />
      <path d="M8 15.5h2" />
    </>
  ),
  workouts: (
    <>
      <path d="M7 6v12" />
      <path d="M17 6v12" />
      <path d="M3.5 9v6" />
      <path d="M20.5 9v6" />
      <path d="M7 12h10" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.9 3.1-6 7-6s7 2.1 7 6" />
    </>
  ),
};

/**
 * Phone tab bar. One sliding indicator (the accent bar + a soft halo) FLIPs
 * between the five items instead of each item growing its own bar; the icon
 * you tapped pops once. The nav order here IS the shell's axis
 * (navOrder.js) - the route transition slides pages along it.
 */
export function BottomNav() {
  const { currentUser } = useAuth();
  const { guardedClick } = useGuardedNav();
  const { pathname } = useLocation();
  const hostRef = useRef(null);
  const [tapped, setTapped] = useState(null);
  const { activeSession } = useActiveSession();
  const hiddenBarId = useSyncExternalStore(subscribeHiddenWorkoutBar, getHiddenWorkoutBarId);
  const arena = useArenaView();
  /* The resume bar was swiped away: a square accent pixel on Home says the
     workout is still there (MXF12). Home itself already shows the card. */
  const workoutPip =
    Boolean(activeSession) && hiddenBarId === String(activeSession.id) && pathname !== "/";
  /* Under Arena the live logger lights Home (the platform), not History.
     Computed before the auth early-return so hook order stays stable. */
  const liveLogger =
    Boolean(arena) &&
    activeSession != null &&
    pathname === `/sessions/${activeSession.id}`;
  const activeIndex = liveLogger ? 0 : sectionIndexOf(pathname);

  if (!currentUser) return null;

  return (
    <nav className="bottom-nav" aria-label="Main" ref={hostRef}>
      <SlidingIndicator
        containerRef={hostRef}
        activeKey={activeIndex}
        selector=".bottom-nav__item.active"
      />
      {NAV_SECTIONS.map(({ key, label, to, end }, i) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => {
            let on = isActive || activeIndex === i;
            if (liveLogger) on = key === "home";
            return `bottom-nav__item${on ? " active" : ""}`;
          }}
          onClick={(e) => {
            setTapped((t) => ({ key, seq: (t?.seq || 0) + 1 }));
            guardedClick(to, { end })(e);
          }}
        >
          <svg
            key={tapped && tapped.key === key ? `pop-${tapped.seq}` : "icon"}
            className={`bottom-nav__icon${tapped && tapped.key === key ? " bottom-nav__icon--tapped" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {ICONS[key]}
          </svg>
          {key === "home" && workoutPip ? <span className="bottom-nav__pip" aria-hidden="true" /> : null}
          <span className="bottom-nav__label">{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
