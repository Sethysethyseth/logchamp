import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, useNavigationType, useOutlet } from "react-router-dom";
import "../../styles/shell-motion.css";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { routeDirection } from "./navOrder.js";
import { flipSourcePending, takeRouteFade } from "./useFlip.js";
import { arenaArrivalScroll } from "../../lib/arenaFold.js";
import { glanceShown, paintGlance, syncGlance } from "../../lib/glance.js";
import { tabIndexOf, takeTabSwipeNav } from "../../lib/tabSwipe.js";
import { dropTabPictures, keepTabPicture, trailRows, TRAIL } from "../../lib/tabPictures.js";
import { GlanceSkeleton } from "../glance/GlancePage.jsx";
import { LoadingState } from "../LoadingState.jsx";
import { TabWarm } from "./TabWarm.jsx";
import { useTabSwipe } from "./useTabSwipe.js";

/**
 * MX5 shared-axis route transition. Mounted as a pathless layout route in
 * App.jsx, so it wraps the page outlet and nothing else (the masthead, the
 * persistent workout bar and the bottom nav stay put).
 *
 * The navigation itself is never gated: the router has already changed
 * location by the time this runs - the transition only decorates it.
 *
 * - With the View Transitions API (progressive enhancement): the previous
 *   page is held for one commit while the browser snapshots it, then the new
 *   page renders inside `startViewTransition`. `::view-transition` is
 *   pointer-events: none (shell-motion.css), so a tap mid-transition lands on
 *   the live page and wins; a second navigation skips the running
 *   transition. Direction rides on `html[data-mx-dir]`.
 * - Tab to tab on a phone (`html[data-mx-tab]`): both pages cross the full
 *   width as one push, in step with the Arena's camera. The old page is held
 *   at its own height on screen (--mx-tab-dy), so nothing drifts up or down.
 * - Without it: the new page is already in the DOM; a WAAPI enter slide runs
 *   on the wrapper (no remount, no key) - old page leaves instantly.
 * - Reduced motion: both paths become a short crossfade (CSS + the WAAPI
 *   branch below).
 * - PUSH navigations start the new page at the top, so a page that slides in
 *   slides in at its head; back/forward keep the browser's own scroll.
 * - When a list -> detail FLIP is pending (useFlip), the axis is dropped for
 *   a fade so the two motions never fight.
 */

const supportsViewTransitions =
  typeof document !== "undefined" && typeof document.startViewTransition === "function";

const SLIDE_PX = 28;

function enterKeyframes(dir) {
  if (prefersReducedMotion() || dir === "fade") {
    return [{ opacity: 0 }, { opacity: 1 }];
  }
  const from = dir === "back" ? -SLIDE_PX : SLIDE_PX;
  return [
    { opacity: 0, transform: `translateX(${from}px)` },
    { opacity: 1, transform: "translateX(0)" },
  ];
}

/* The next tab, riding in beside the page during a sideways drag
   (useTabSwipe): a picture of the page as you last left it. Before a first
   visit there is none, so it is the skeletons the tab shows while it loads,
   under its own title. */
const GHOST_SKELETON = {
  home: { variant: "card" },
  analytics: { variant: "analytics" },
  blocks: { variant: "library", rows: 3 },
  workouts: { variant: "history", rows: 5 },
  profile: { variant: "settings" },
};

function TabGhost({ ghost, ghostRef }) {
  const { picture } = ghost;
  const hang = useCallback(
    (el) => {
      el?.replaceChildren(...(picture ? [picture] : []));
      paintGlance(el, true); // it was taken at another scroll
    },
    [picture]
  );
  const glance = ghost.key !== "home" && document.documentElement.hasAttribute("data-arena") && glanceShown();
  const skeleton = GHOST_SKELETON[ghost.key] || { variant: "list" };
  return (
    <div ref={ghostRef} className="mx-tab-ghost" style={{ top: ghost.top }} aria-hidden="true" inert>
      {picture ? (
        <div className="container main" data-tab-page="" ref={hang} />
      ) : glance ? (
        <div className="container main" data-tab-page="">
          <div className="glance-anchor">
            <div className="glance">
              <GlanceSkeleton />
            </div>
          </div>
        </div>
      ) : (
        <div className="container main stack" data-tab-page="">
          {ghost.key === "home" ? null : <h1 className="page-title">{ghost.label}</h1>}
          <LoadingState tone="skeleton" delayed={false} caption={false} {...skeleton} />
        </div>
      )}
    </div>
  );
}

export function RouteTransition() {
  const outlet = useOutlet();
  const { pathname } = useLocation();
  const navType = useNavigationType();
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const { ghost, ghostRef } = useTabSwipe({ wrapperRef, pathname, navigate });
  const prevPathRef = useRef(pathname);
  /* The Arena stage mode of the route we are leaving. ArenaStage's layout
     effect runs first and already holds the NEW route's mode, so read the
     one recorded at the end of the previous run (reviewer fix, ar-r1b). */
  const prevArenaModeRef = useRef(null);
  const vtRef = useRef(null);
  const lastLiveOutletRef = useRef(outlet);
  const [committed, setCommitted] = useState(pathname);

  const showLive = !supportsViewTransitions || committed === pathname;
  const content = showLive ? outlet : lastLiveOutletRef.current;

  useLayoutEffect(() => {
    if (showLive) lastLiveOutletRef.current = outlet;
  });

  useLayoutEffect(() => {
    const from = prevPathRef.current;
    if (from === pathname) return undefined;
    prevPathRef.current = pathname;

    /* Fade (no slide, no View Transition snapshot) when a shrink will run:
       the forward tap set the flag, or we are leaving a shrink source for
       Workouts - the source is still mounted at this point, so ask it.
       Under Arena, also fade when leaving the live-logger strip: a view
       transition snapshot across the stage height change aborts with a
       page error ("Viewport size changed"). */
    const swiped = takeTabSwipeNav();
    const tabToTab = tabIndexOf(from) !== -1 && tabIndexOf(pathname) !== -1;
    // The page being left is still on screen here (a swipe has kept its own already).
    if (tabToTab && !swiped && supportsViewTransitions) keepTabPicture(from, wrapperRef.current);
    if (pathname.startsWith("/profile/")) dropTabPictures(); // a setting may change how every page looks
    const fadeFlag = takeRouteFade() || swiped === "fade";
    const toHistoryShrink = pathname === "/sessions" && flipSourcePending();
    const arenaLeavingStrip =
      typeof document !== "undefined" &&
      document.documentElement.hasAttribute("data-arena") &&
      prevArenaModeRef.current === "working" &&
      from !== pathname;
    const dir =
      fadeFlag || toHistoryShrink || arenaLeavingStrip ? "fade" : routeDirection(from, pathname);
    const push = navType === "PUSH";
    /* A replaced route (Finish, Discard, a redirect) is a new page too: it
       starts at the top, so Home opens to the room and its SAVED board
       instead of inheriting the logger's scroll. */
    const replaced = navType === "REPLACE";
    /* Under Arena a tab change keeps the page's top edge where it is: the
       new page starts with as much of the room showing as the old one had
       (lib/arenaFold.js). After the logger, always the top. */
    const arenaOn =
      typeof document !== "undefined" && document.documentElement.hasAttribute("data-arena");
    /* Back and Forward: the browser puts the old scroll back itself. The
       room's size cuts instead of easing, with anchoring off (arena.css), or
       the page would be carried down by the room still opening above it. */
    const root = document.documentElement;
    const uncut = () =>
      requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.arenaSnap));
    if (navType === "POP" && arenaOn) root.dataset.arenaSnap = "";
    const scrollTop = () => {
      if (typeof window === "undefined") return;
      if (navType === "POP") uncut();
      else if ((arenaLeavingStrip && !tabToTab) || replaced) window.scrollTo(0, 0);
      else if (push) {
        const y = arenaOn ? arenaArrivalScroll() : 0;
        if (y > 0) {
          /* Folded to folded: the spacer's size change cuts instead of
             easing, and scroll anchoring is off for the cut (arena.css), or
             the page would be scrolled against a height that is still
             moving, or pulled back to the old page's scroll, and miss the
             fold. */
          root.dataset.arenaSnap = "";
          void root.offsetHeight;
          window.scrollTo(0, y);
          uncut();
        } else window.scrollTo(0, 0);
      }
      if (arenaOn) syncGlance();
    };

    /* A pending FLIP fades the live page instead of snapshotting it, so the
       card surface (a sibling of this wrapper, on #root) stays visible and
       the grow/shrink reads as the same motion as the fade. */
    const reduced = prefersReducedMotion();
    const flipFade = dir === "fade" && !reduced;

    /* A swipe carried the page in under the finger: commit and place the
       scroll, with no entrance on top. */
    if (swiped === "carried") {
      if (supportsViewTransitions) setCommitted(pathname);
      scrollTop();
      return undefined;
    }

    if (!supportsViewTransitions || flipFade) {
      if (flipFade && supportsViewTransitions) {
        /* Do not flushSync inside useLayoutEffect - React warns
           ("flushSync was called from inside a lifecycle method"). Commit
           synchronously via the layout effect's own setState instead; the
           WAAPI enter still runs on the committed page. */
        setCommitted(pathname);
      }
      scrollTop();
      const el = wrapperRef.current;
      if (el && typeof el.animate === "function") {
        const a = el.animate(enterKeyframes(dir), {
          duration: reduced ? 180 : 420,
          easing: reduced ? "ease-out" : "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "backwards",
        });
        return () => a.cancel();
      }
      return undefined;
    }

    if (vtRef.current) {
      try {
        vtRef.current.skipTransition();
      } catch {
        /* already finished */
      }
      vtRef.current = null;
    }
    const html = document.documentElement;
    html.dataset.mxDir = dir;
    const tab = dir !== "fade" && !reduced && tabToTab;
    if (tab) html.dataset.mxTab = "";
    else delete html.dataset.mxTab;
    const topOf = () => wrapperRef.current?.getBoundingClientRect().top ?? 0;
    const commit = () => {
      const was = topOf();
      flushSync(() => setCommitted(pathname));
      scrollTop();
      if (!tab) return;
      html.style.setProperty("--mx-tab-dy", `${Math.round(was - topOf())}px`);
      // The new page's rows trail it in and close up as it lands, as in a swipe.
      if (window.innerWidth >= 720) return;
      const side = dir === "back" ? -1 : 1;
      for (const { el, at } of trailRows(wrapperRef.current)) {
        if (at <= 0) continue;
        el.animate([{ transform: `translateX(${side * at * TRAIL * 100}vw)` }, { transform: "none" }], {
          duration: 460,
          easing: "cubic-bezier(0.25, 1, 0.5, 1)",
        });
      }
    };
    let transition = null;
    try {
      transition = document.startViewTransition(commit);
    } catch {
      commit();
      delete html.dataset.mxDir;
      delete html.dataset.mxTab;
      return undefined;
    }
    vtRef.current = transition;
    /* Never leave VT promises unhandled - an abort must not surface as a pageerror. */
    transition.ready.catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        /* A newer transition owns these now. */
        if (vtRef.current !== transition) return;
        vtRef.current = null;
        delete html.dataset.mxDir;
        delete html.dataset.mxTab;
        html.style.removeProperty("--mx-tab-dy");
      });
    return undefined;
  }, [pathname, navType]);

  /* After the effect above: remember this route's Arena mode for the next navigation. */
  useLayoutEffect(() => {
    prevArenaModeRef.current =
      typeof document !== "undefined" && document.documentElement.hasAttribute("data-arena-working")
        ? "working"
        : null;
  });

  return (
    <>
      <div ref={wrapperRef} className="mx-route">
        {content}
      </div>
      {ghost ? <TabGhost key={ghost.key} ghost={ghost} ghostRef={ghostRef} /> : null}
      <TabWarm pathname={pathname} />
    </>
  );
}
