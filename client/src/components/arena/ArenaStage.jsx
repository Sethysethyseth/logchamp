import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useActiveSession } from "../../context/ActiveSessionContext.jsx";
import { loadAnalyticsWeeks } from "../../lib/analyticsRangePref.js";
import { countCompleted, weekStreak } from "../../lib/profileStats.js";
import {
  banners,
  blockBoard,
  STAND_WEEKS,
  seatSpot,
  seatIndex,
  weekFaces,
} from "../../lib/arenaBoards.js";
import { resetArenaFacts, useArenaFacts } from "../../lib/arenaFacts.js";
import { readArenaPick, setArenaPick, subscribeArenaPick } from "../../lib/arenaPick.js";
import { muscleNamed, platformFor } from "../../lib/arenaPlatform.js";
import {
  ARENA_RAIL_ROWS,
  ARENA_STRIP_SVH,
  arenaSize,
  stageRide,
  stripPlace,
  stripReveal,
} from "../../lib/arenaSheet.js";
import { ANALYTICS_VIEW_KEYS, ANALYTICS_VIEW_LABELS } from "../../lib/screenLayout.js";
import { noteArenaFold, setArenaFoldRoom } from "../../lib/arenaFold.js";
import { useTrainingPrefs } from "../../lib/trainingPrefs.js";
import { setArenaTour, useArenaTour } from "../../lib/arenaTour.js";
import { REST_TIMER_EVENT, readRestRun } from "../../lib/restTimer.js";
import { TAB_SWIPE_EVENT } from "../../lib/tabSwipe.js";
import { SCENE_SIGNAL_EVENT } from "../../lib/sceneSignal.js";
import { sessionDisplayTitle } from "../../lib/sessionDisplay.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { CHEER_MS, createArena } from "./arenaEngine.js";
import { registerCrownBoard } from "../motion/crownIntroStore.js";
import "./arena.css";

const DAY_MS = 86400000;
/* Matches the stage's 440ms size change in arena.css. */
const SETTLE_MS = 460;

/* Route -> place in the arena (where the camera stands), and what the strip reads. */
function placeFor(pathname, activeId) {
  if (pathname === "/") return ["home", "home"];
  if (pathname.startsWith("/analytics")) return ["analytics", "analytics"];
  if (pathname.startsWith("/profile")) return ["profile", "profile"];
  if (pathname.startsWith("/sessions/")) {
    const live = activeId != null && pathname === `/sessions/${activeId}`;
    return live ? ["home", null] : ["history", "history"];
  }
  if (pathname.startsWith("/sessions")) return ["history", "history"];
  if (pathname.startsWith("/log-workout")) return ["home", null];
  return ["library", "library"];
}

/* The workout a History route has open: `/sessions/:id`, not the live one. */
function selectedIdFor(pathname, activeId) {
  const m = pathname.match(/^\/sessions\/([^/]+)/);
  if (!m || (activeId != null && m[1] === String(activeId))) return null;
  return m[1];
}

const setsOf = (session) => session?._count?.sets ?? (Array.isArray(session?.sets) ? session.sets.length : 0);
const doneAt = (session) => {
  const t = new Date(session?.completedAt || NaN).getTime();
  return Number.isNaN(t) ? null : t;
};

/* The next local midnight - the week's edge. A store, so render stays pure; it checks once a minute. */
const nextMidnight = () => new Date().setHours(24, 0, 0, 0);
function subscribeDay(onChange) {
  const id = window.setInterval(onChange, 60000);
  return () => window.clearInterval(id);
}
function subscribeStorage(onChange) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** What the room shows from real training: the week, eight weeks of sets, the stands (each week's workouts by day). */
function roomFacts(sessions, midnight) {
  const days = [0, 0, 0, 0, 0, 0, 0];
  const bars = [0, 0, 0, 0, 0, 0, 0, 0];
  let weekSets = 0;
  let weekWorkouts = 0;
  let seats = 0;
  const crowd = Array.from({ length: STAND_WEEKS }, () => [0, 0, 0, 0, 0, 0, 0]);
  for (const session of sessions || []) {
    const at = doneAt(session);
    if (at == null) continue;
    seats += 1;
    const dayAgo = Math.floor((midnight - at) / DAY_MS);
    if (dayAgo >= 0 && dayAgo < 7) {
      days[6 - dayAgo] = 1;
      weekSets += setsOf(session);
      weekWorkouts += 1;
    }
    const weekAgo = Math.floor(dayAgo / 7);
    if (weekAgo >= 0 && weekAgo < 8) bars[7 - weekAgo] += setsOf(session);
    if (weekAgo >= 0 && weekAgo < STAND_WEEKS) crowd[STAND_WEEKS - 1 - weekAgo][6 - (dayAgo % 7)] += 1;
  }
  return { week: { days, sets: weekSets, workouts: weekWorkouts }, bars, seats, crowd };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* The Analytics page's views, in its tab order, as its tabs name them. */
const viewOf = (search) => {
  const view = new URLSearchParams(search).get("view");
  return ANALYTICS_VIEW_KEYS.includes(view) ? view : ANALYTICS_VIEW_KEYS[0];
};

/** The one line the full view keeps on screen, per place, from the same facts as the strip. */
function peekLine(place, facts, live, weeks, here) {
  if (live && place === "home") return `In progress · ${plural(live.sets, "set", "sets")} logged`;
  if (place === "history" && here.selected) {
    return `${here.selected.title} · workout ${here.seat + 1} of ${facts.seats}`;
  }
  if (place === "library" && here.block) {
    return `${here.block.name || "Your block"} · week ${here.block.week} of ${here.block.weeks}`;
  }
  if (place === "profile") {
    const lead = here.streak >= 1 ? `${here.streak} week streak` : `${plural(facts.seats, "workout", "workouts")} logged`;
    return `${lead} · ${here.hung} of 3 milestones`;
  }
  if (place === "home") {
    return `Last 7 days: ${plural(facts.week.workouts, "workout", "workouts")} · ${plural(facts.week.sets, "set", "sets")}`;
  }
  if (place === "analytics") {
    const n = Math.min(weeks, facts.bars.length);
    return `Last ${n} weeks: ${plural(facts.bars.slice(-n).reduce((a, b) => a + b, 0), "set", "sets")}`;
  }
  if (place === "history") return `${plural(facts.seats, "workout", "workouts")} · a row per week, a section per day`;
  if (place === "library") return "Your workouts and blocks";
  return `${plural(facts.seats, "workout", "workouts")} logged`;
}

/* The strip's opacity follows the scroll exactly. A route's size change
   fades it in place instead (route = true); it never slides. */
function applyStrip(st, route) {
  const { geom, strip } = st;
  const ride = stageRide({ scrollY: window.scrollY, openPx: geom.openPx, stripPx: geom.stripPx });
  const reveal = stripReveal({ ride, openPx: geom.openPx, stripPx: geom.stripPx });
  const reduced = prefersReducedMotion();
  if (reveal !== geom.reveal) {
    if (route && !reduced) strip.dataset.fade = reveal > geom.reveal ? "in" : "out";
    else delete strip.dataset.fade;
    geom.reveal = reveal;
    strip.style.opacity = String(reduced ? (reveal >= 1 ? 1 : 0) : reveal);
    strip.classList.toggle("arena-strip--full", reveal >= 1);
  }
  const showStrip = reveal > 0;
  const covered = reveal >= 1;
  window.clearTimeout(st.coverTimer);
  const push = (patch) => {
    Object.assign(geom, patch);
    st.arena.set(patch);
  };
  if (showStrip !== geom.strip) push({ strip: showStrip });
  if (covered !== geom.covered) {
    // A route shrinking to the strip keeps drawing the room until the stage has settled.
    if (covered && route && !reduced) st.coverTimer = window.setTimeout(() => push({ covered: true }), SETTLE_MS);
    else push({ covered });
  }
}

/* The full view shows every row of the room; an open page only its own share, and
   the rows above that are never drawn. */
function showRows(st) {
  st.arena.show(st.tour ? 0 : Math.max(st.geom.openPx, st.geom.stripPx), SETTLE_MS);
}

/* Target sizes in px, read only on a route change or a resize - never per scroll. */
function measureStage(st) {
  const root = document.documentElement.style;
  /* Fold end: strip (18svh) on live logger / live Home; rail (11 room px) elsewhere. */
  if (st.foldStrip) root.setProperty("--arena-strip-h", `${ARENA_STRIP_SVH}svh`);
  else root.setProperty("--arena-strip-h", `calc(${ARENA_RAIL_ROWS} * var(--arena-px, 4px))`);
  st.geom.openPx = st.probe.offsetHeight || 0;
  st.geom.stripPx = st.stripProbe.offsetHeight || 0;
  const nav = document.querySelector(".app > .nav");
  const top = nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0;
  root.setProperty("--arena-top", `${top}px`);
  showRows(st);
  setArenaFoldRoom(st.mode === "open" ? Math.ceil(st.geom.openPx - st.geom.stripPx) : 0);
}

/* A size from arenaSheet.js as the css height of the stage. */
function stageHeight(size) {
  if (size.mode === "tour") return `calc(${size.svh}svh - var(--arena-tour-gap) - var(--arena-top))`;
  if (size.mode === "rail") return `calc(${size.rows} * var(--arena-px, 4px))`;
  return `${size.svh}svh`;
}

const HOLD_MS = 480;
/* Css px a press may wander and still count as a tap or a hold. */
const TAP_PX = 10;
/* Degrees the platform turns per css px of a sideways drag. */
const TURN_DEG = 0.6;

/* Look closer. Hold or pinch out to zoom in where you pressed (it turns the
   full view on first); drag to look around; a tap steps back, unless it
   lands on the Log or on the platform's gear; pinch in steps back. On Analytics a sideways drag at 1x
   turns the platform (`st.turns`). A tap at 1x is left to the button's
   click, which toggles the full view. Returns the cleanup. */
function bindLook(st, stage, canvas) {
  const ptrs = new Map();
  let press = null;
  let pinch = null;
  let hold = 0;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return st.arena.toWorld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const zoomIn = (point) => {
    setArenaTour(true);
    st.look(point);
  };
  const down = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    ptrs.set(e.pointerId, e);
    window.clearTimeout(hold);
    if (ptrs.size === 1) st.swallow = false;
    if (ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      pinch = pinch || { d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, done: false };
      press = null;
      st.swallow = true;
      return;
    }
    press = { x0: e.clientX, y0: e.clientY, from: st.arena.focus(), yaw: st.arena.yaw(), turning: false, moved: 0, dead: false, point: at(e) };
    if (st.arena.zoomed()) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      return;
    }
    hold = window.setTimeout(() => {
      if (!press || press.moved >= TAP_PX) return;
      press.dead = true;
      st.swallow = true;
      zoomIn(press.point);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* no haptics here - fine */
      }
    }, HOLD_MS);
  };
  const move = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, e);
    if (pinch) {
      if (ptrs.size < 2 || pinch.done) return;
      const [a, b] = [...ptrs.values()];
      const k = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / pinch.d0;
      if (k > 1.3 && !st.arena.zoomed()) {
        pinch.done = true;
        zoomIn(at({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }));
      } else if (k < 0.77 && st.arena.zoomed()) {
        pinch.done = true;
        st.back();
      }
      return;
    }
    if (!press) return;
    const dx = e.clientX - press.x0;
    const dy = e.clientY - press.y0;
    press.moved = Math.max(press.moved, Math.hypot(dx, dy));
    if (st.turns && !press.dead && !st.arena.zoomed()) {
      if (!press.turning && Math.abs(dx) >= TAP_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        press.turning = true;
        st.swallow = true;
        window.clearTimeout(hold);
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          /* already released */
        }
      }
      if (press.turning) st.arena.turn(press.yaw + dx * TURN_DEG);
      return;
    }
    if (press.dead || !st.arena.zoomed()) return;
    const r = canvas.getBoundingClientRect();
    st.arena.pan(press.from, dx / r.width, dy / r.height);
  };
  const up = (e) => {
    const had = ptrs.delete(e.pointerId);
    window.clearTimeout(hold);
    if (pinch) {
      if (ptrs.size === 0) pinch = null;
      press = null;
      return;
    }
    const p = press;
    press = null;
    if (!had || !p || p.dead || !st.arena.zoomed()) return;
    // Up close a tap never toggles the full view: the Log or the gear answers it, anything else steps back.
    st.swallow = true;
    if (e.type === "pointerup" && p.moved < TAP_PX) {
      if (st.arena.tapLog(p.point)) st.onCheer();
      else if (!st.arena.tapGear(p.point)) st.back();
    }
  };
  const block = (e) => e.preventDefault();
  stage.addEventListener("pointerdown", down);
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("contextmenu", block);
  stage.addEventListener("selectstart", block);
  return () => {
    window.clearTimeout(hold);
    stage.removeEventListener("pointerdown", down);
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", up);
    stage.removeEventListener("contextmenu", block);
    stage.removeEventListener("selectstart", block);
  };
}

/* Css px a touch must travel before it is read as a swipe on the sheet. */
const SWIPE_SLOP = 6;
/* Px per ms: a flick this fast decides the way, wherever the edge was let go. */
const FLICK = 0.35;
const NO_PULL = 'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [data-no-arena-pull]';

/* Swipe in and out of the full view (Seth, Nov 16: the full view felt locked -
   only a tap got you out). The sheet's edge follows the finger between the
   open room and the full view: pull down at the top of an open page to bring
   the whole room in, push up in the full view to bring the page back. While
   the finger is down --arena-drag-h overrides the route's height with no
   transition; on release the same 440ms curve carries it to wherever it is
   going. Pages that fold to the strip or the rail have no open size to track
   through, so there an upward flick just leaves the full view. Returns the
   cleanup. */
function bindSwipe(st, stage) {
  const root = document.documentElement;
  let g = null;
  let settle = 0;
  const clear = () => {
    window.clearTimeout(settle);
    delete root.dataset.arenaDrag;
    root.style.removeProperty("--arena-drag-h");
    showRows(st);
  };
  st.clearDrag = () => {
    if (g) drop(g);
    g = null;
    clear();
  };
  const restPx = () => {
    if (!st.tour) return st.geom.openPx;
    st.probe.style.height = st.restCss;
    const px = st.probe.offsetHeight;
    st.probe.style.height = "";
    return px;
  };
  const start = (e) => {
    if (g) drop(g);
    g = null;
    if (e.touches.length !== 1 || st.arena.zoomed()) return;
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest(NO_PULL) || document.body.style.overflow === "hidden") return;
    if (st.tour) {
      if (!el.closest(".arena-stage, .arena-peek, .arena-sheet")) return;
    } else if (st.mode !== "open" || window.scrollY > 0 || !el.closest(".arena-spacer, .arena-sheet")) {
      return;
    }
    const t = e.touches[0];
    window.clearTimeout(settle);
    g = { id: t.identifier, x0: t.clientX, y0: t.clientY, fromTour: st.tour, on: false, h: 0, trail: [], el };
    // On the touched element itself: a touch keeps reporting to its target
    // even after React takes that element out of the page (the full view's line).
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
  };
  const drop = (was) => {
    was.el.removeEventListener("touchmove", move);
    was.el.removeEventListener("touchend", end);
    was.el.removeEventListener("touchcancel", end);
  };
  const move = (e) => {
    if (!g) return;
    const t = e.touches.length === 1 && e.touches[0].identifier === g.id ? e.touches[0] : null;
    if (!t) {
      end(e);
      return;
    }
    const dx = t.clientX - g.x0;
    const dy = t.clientY - g.y0;
    if (!g.on) {
      if (Math.hypot(dx, dy) < SWIPE_SLOP) return;
      const mine = (g.fromTour ? dy < 0 : dy > 0) && Math.abs(dy) > Math.abs(dx);
      if (!mine || e.defaultPrevented || st.arena.zoomed() || (!g.fromTour && window.scrollY > 0)) {
        drop(g);
        g = null;
        return;
      }
      const top = parseFloat(root.style.getPropertyValue("--arena-top")) || 0;
      g.on = true;
      g.hi = stage.offsetHeight - top;
      g.lo = restPx();
      g.dy0 = dy;
      g.track = st.restMode === "open" && g.hi - g.lo > 40;
      g.h = g.fromTour ? g.hi : g.lo;
      st.arena.show(0); // the rows the pull uncovers
      st.swallow = true; // this touch is a swipe, not the tap that toggles the full view
      if (g.track) {
        root.dataset.arenaDrag = "";
        root.style.setProperty("--arena-drag-h", `${g.h}px`);
        // The page comes back under the finger, not after it.
        if (g.fromTour) setArenaTour(false);
      }
    }
    if (e.cancelable) e.preventDefault();
    g.trail.push([e.timeStamp, t.clientY]);
    if (g.trail.length > 6) g.trail.shift();
    if (!g.track) return;
    let h = (g.fromTour ? g.hi : g.lo) + dy - g.dy0;
    // Past the open size the edge gives a little, then holds.
    if (h < g.lo) h = g.lo - Math.min(28, (g.lo - h) * 0.25);
    g.h = Math.min(g.hi, h);
    root.style.setProperty("--arena-drag-h", `${g.h}px`);
  };
  const end = (e) => {
    const was = g;
    g = null;
    if (!was) return;
    drop(was);
    if (!was.on) return;
    const [t0, y0] = was.trail[0] || [0, 0];
    const [t1, y1] = was.trail[was.trail.length - 1] || [0, 0];
    const v = t1 - t0 > 0 && e.timeStamp - t1 < 120 ? (y1 - y0) / (t1 - t0) : 0;
    const cancelled = e.type === "touchcancel";
    if (!was.track) {
      if (!cancelled && was.fromTour && (v < -FLICK || y1 - was.y0 < -48)) setArenaTour(false);
      return;
    }
    const at = (was.h - was.lo) / (was.hi - was.lo);
    let toTour = was.fromTour ? at > 0.72 : at > 0.28;
    if (cancelled) toTour = was.fromTour;
    else if (Math.abs(v) > FLICK) toTour = v > 0;
    // Hand the edge to the stage's own transition, from where the finger left it.
    delete root.dataset.arenaDrag;
    void stage.offsetHeight;
    root.style.setProperty("--arena-drag-h", `${toTour ? was.hi : was.lo}px`);
    setArenaTour(toTour);
    settle = window.setTimeout(clear, SETTLE_MS);
  };
  document.addEventListener("touchstart", start, { passive: true });
  return () => {
    st.clearDrag();
    document.removeEventListener("touchstart", start);
  };
}

/**
 * Arena view (beta). The stage sits in the page flow above the sheet and
 * moves with the sheet's top edge as one piece: the window scroll carries
 * both, and `position: sticky` holds the stage at strip height. A route's
 * size change grows or shrinks the spacer the stage is anchored to, so the
 * room can never move against the sheet's edge. The camera only walks
 * sideways. Nothing inside a page has to know the arena exists.
 */
export function ArenaStage() {
  const canvasRef = useRef(null);
  const stageBtnRef = useRef(null);
  const stripRef = useRef(null);
  const probeRef = useRef(null);
  const stripProbeRef = useRef(null);
  const arenaRef = useRef(null);
  const stageRef = useRef(null);
  const { pathname, search } = useLocation();
  const tour = useArenaTour();
  const { sessions, activeSession } = useActiveSession();
  const activeId = activeSession?.id ?? null;
  const [place, facet] = placeFor(pathname, activeId);
  const live = activeId != null;
  const restOn = useTrainingPrefs().restTimer?.enabled !== false;
  const size = arenaSize({ pathname, tour, live, activeId, restOn });
  /* Where this route's stage rests once the full view ends (the swipe's other end). */
  const rest = tour ? arenaSize({ pathname, tour: false, live, activeId, restOn }) : size;
  const toStrip = stripPlace({ pathname, live, activeId, restOn });
  /* The working pages (live Home, the live logger): leaving one fades and
     opens the next page at the top (RouteTransition reads this). */
  const working = live && (pathname === "/" || pathname === `/sessions/${activeId}`);
  const [cheer, setCheer] = useState(false);
  const cheerTimer = useRef(0);

  useLayoutEffect(() => {
    // Facts published before this stage existed may belong to another account; pages publish again on their next load.
    resetArenaFacts();
    setArenaPick({ lift: null, muscle: null });
    const canvas = canvasRef.current;
    const arena = createArena(canvas, stripRef.current);
    const st = {
      arena,
      strip: stripRef.current,
      probe: probeRef.current,
      stripProbe: stripProbeRef.current,
      geom: { openPx: 0, stripPx: 0, reveal: -1, covered: false, strip: false },
      foldStrip: true,
      mode: null,
      tour: false,
      restMode: null,
      restCss: "",
      clearDrag: () => {},
      coverTimer: 0,
      turns: false, // a sideways drag turns the platform
      swallow: false, // the next click belongs to a closer-look gesture, not the full-view toggle
    };
    const stage = stageBtnRef.current;
    st.look = (point) => {
      arena.look(point);
      stage.dataset.zoom = "";
    };
    st.back = () => {
      arena.back();
      delete stage.dataset.zoom;
    };
    // Zoomed in on the Log the scoreboard is off screen: the line carries the cheer.
    st.onCheer = () => {
      window.clearTimeout(cheerTimer.current);
      setCheer(true);
      cheerTimer.current = window.setTimeout(() => setCheer(false), CHEER_MS);
    };
    arenaRef.current = arena;
    stageRef.current = st;
    const offBoard = registerCrownBoard({
      box: () => {
        const at = arena.crownAt();
        const r = canvas.getBoundingClientRect();
        if (!at || r.top + at.y * r.height < 0) return null;
        return { x: r.left + at.x * r.width, y: r.top + at.y * r.height, w: at.w * r.width };
      },
      land: () => arena.relight(),
    });
    const unbindLook = bindLook(st, stage, canvas);
    const unbindSwipe = bindSwipe(st, stage);
    arena.resize();
    const ro = new ResizeObserver(() => {
      arena.resize();
      measureStage(st);
      applyStrip(st, false);
    });
    ro.observe(canvas);
    // The navbar renders only once auth settles; its height sets --arena-top on desktop.
    let nav = null;
    const watchNav = () => {
      const next = document.querySelector(".app > .nav");
      if (next === nav) return;
      if (nav) ro.unobserve(nav);
      nav = next;
      if (nav) ro.observe(nav);
      else measureStage(st);
    };
    watchNav();
    const app = canvas.closest(".app");
    const navMo = new MutationObserver(watchNav);
    if (app) navMo.observe(app, { childList: true });
    const mo = new MutationObserver(() => arena.recolor());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-palette", "style"] });
    const onScroll = () => applyStrip(st, false);
    const onVisible = () => arena.set({});
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      offBoard();
      unbindLook();
      unbindSwipe();
      ro.disconnect();
      navMo.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearTimeout(st.coverTimer);
      window.clearTimeout(cheerTimer.current);
      arena.destroy();
      arenaRef.current = null;
      stageRef.current = null;
    };
  }, []);

  /* The stage's height belongs to the route (or the full view); the sheet starts below it. */
  const height = stageHeight(size);
  const restHeight = stageHeight(rest);
  /* Leaving an open page: remember whether its room was folded, so the next
     page arrives the same way (lib/arenaFold.js). Runs before the effect
     below, while the geometry and the mode are still the old route's. */
  const leftPathRef = useRef(pathname);
  useLayoutEffect(() => {
    const st = stageRef.current;
    if (leftPathRef.current === pathname) return;
    leftPathRef.current = pathname;
    // A swipe still settling belongs to the page being left.
    st?.clearDrag();
    if (!st || st.mode !== "open") return;
    const roomPx = st.geom.openPx - st.geom.stripPx;
    noteArenaFold(roomPx > 0 && window.scrollY >= roomPx - 1);
  }, [pathname]);
  useLayoutEffect(() => {
    const st = stageRef.current;
    document.documentElement.style.setProperty("--arena-h", height);
    document.documentElement.dataset.arenaMode = size.mode;
    if (working) document.documentElement.dataset.arenaWorking = "";
    else delete document.documentElement.dataset.arenaWorking;
    if (!st) return;
    st.foldStrip = toStrip;
    st.mode = size.mode;
    st.tour = tour;
    st.restMode = rest.mode;
    st.restCss = restHeight;
    measureStage(st);
    applyStrip(st, true);
    st.arena?.set({ foldMode: toStrip ? "strip" : "rail" });
    /* After CSS fold height lands, force the bitmap to rematch (B1). set()
       already resizes on a foldMode change; this covers same-mode remounts
       and the first paint after --arena-strip-h flips to 18svh. */
    st.arena?.resize();
  }, [height, toStrip, size.mode, working, tour, rest.mode, restHeight]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--arena-h");
      document.documentElement.style.removeProperty("--arena-top");
      document.documentElement.style.removeProperty("--arena-strip-h");
      document.documentElement.style.removeProperty("--arena-px");
      document.documentElement.style.removeProperty("--arena-drag-h");
      delete document.documentElement.dataset.arenaDrag;
      delete document.documentElement.dataset.arenaMode;
      delete document.documentElement.dataset.arenaWorking;
    },
    []
  );

  useEffect(() => {
    arenaRef.current?.set({ place, facet, foldMode: toStrip ? "strip" : "rail" });
  }, [place, facet, toStrip]);

  /* A sideways drag between tabs: the camera travels with the finger toward
     the next tab's place (lib/tabSwipe.js, useTabSwipe). */
  useEffect(() => {
    const onSwipe = (event) => {
      const { to, t } = event.detail || {};
      arenaRef.current?.scrub(to ? placeFor(to, activeId)[0] : null, t);
    };
    window.addEventListener(TAB_SWIPE_EVENT, onSwipe);
    return () => window.removeEventListener(TAB_SWIPE_EVENT, onSwipe);
  }, [activeId]);

  /* A closer look ends with the full view, and on any change of tab. */
  useEffect(() => {
    stageRef.current?.back();
  }, [pathname]);
  useEffect(() => {
    if (!tour) stageRef.current?.back();
  }, [tour]);

  const midnight = useSyncExternalStore(subscribeDay, nextMidnight, nextMidnight);
  const facts = useMemo(() => roomFacts(sessions, midnight), [sessions, midnight]);
  useEffect(() => {
    arenaRef.current?.set(facts);
  }, [facts]);

  /* Analytics follows the page's range: read on every render (so on entering it) and when another tab changes it. */
  const weeks = useSyncExternalStore(subscribeStorage, loadAnalyticsWeeks, loadAnalyticsWeeks);

  /* The boards read what the pages already hold (arenaFacts); until a page publishes, its board keeps today's face. */
  const published = useArenaFacts();
  const unit = loadWeightUnit() === "kg" ? "kg" : "lb";
  const weekSummary = published.week?.summary ?? null;
  const homeFaces = useMemo(
    () => weekFaces({ sets: facts.week.sets, workouts: facts.week.workouts, summary: weekSummary }),
    [facts.week.sets, facts.week.workouts, weekSummary]
  );
  useEffect(() => {
    arenaRef.current?.set({ homeFaces });
  }, [homeFaces]);

  // A summary published for another range than the page's is not shown.
  const analytics = published.analytics;
  const summary = analytics && analytics.weeks === weeks ? analytics.summary : null;
  const pick = useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick);
  const view = viewOf(search);
  const stand = useMemo(() => platformFor(view, summary, pick), [view, summary, pick]);
  useEffect(() => {
    arenaRef.current?.set({ stand, unit });
  }, [stand, unit]);
  /* Gear and plates turn under a sideways drag; the figure faces you. */
  const turns = place === "analytics" && Boolean(stand.gear || stand.plan);
  useEffect(() => {
    if (stageRef.current) stageRef.current.turns = turns;
  }, [turns]);
  const kind = stand.gear ? "gear" : stand.plan ? "plan" : "";
  useEffect(() => {
    arenaRef.current?.turn(0); // something else on the platform, or another place, faces front
  }, [kind, place]);

  const block = useMemo(() => blockBoard(published.block), [published.block]);
  useEffect(() => {
    arenaRef.current?.set({ block });
  }, [block]);

  /* History follows the workout you have open; with none, the newest fan. */
  const selectedId = selectedIdFor(pathname, activeId);
  const seat = useMemo(() => seatIndex(sessions, selectedId), [sessions, selectedId]);
  const selected = useMemo(() => {
    if (selectedId == null) return null;
    const session = (sessions || []).find((x) => String(x?.id) === selectedId && doneAt(x) != null);
    return session ? { title: sessionDisplayTitle(session), completedAt: session.completedAt } : null;
  }, [sessions, selectedId]);
  const spot = useMemo(() => seatSpot(sessions, selectedId, midnight), [sessions, selectedId, midnight]);
  useEffect(() => {
    arenaRef.current?.set({ spot });
  }, [spot]);

  const streak = useMemo(() => weekStreak(sessions, new Date(midnight - 1)), [sessions, midnight]);
  const workoutCount = useMemo(() => countCompleted(sessions), [sessions]);
  useEffect(() => {
    arenaRef.current?.set({ streak });
  }, [streak]);

  const progress = published.block?.progress;
  const here = {
    selected,
    seat,
    streak,
    hung: banners(workoutCount).filter((b) => b.earned).length,
    block: block
      ? {
          name: published.block?.name,
          week: progress?.currentWeekOrder ?? 1,
          weeks: Array.isArray(progress?.weeks) ? progress.weeks.length : 0,
        }
      : null,
  };

  const liveStart = activeSession ? new Date(activeSession.startedAt || activeSession.performedAt).getTime() : null;
  const liveSets = setsOf(activeSession);
  const publishedLive = published.liveBlock;
  const publishedName = published.liveName;
  const liveName =
    (publishedName &&
      activeId != null &&
      String(publishedName.sessionId) === String(activeId) &&
      publishedName.name) ||
    (publishedLive &&
      activeId != null &&
      String(publishedLive.sessionId) === String(activeId) &&
      publishedLive.name) ||
    (activeSession ? sessionDisplayTitle(activeSession) : "");
  /* Block-day `n OF total`: SessionDetailPage publishes blockProgress via
     publishArenaFacts (liveBlock). Without it the strip falls back to SET n. */
  const liveBlock =
    publishedLive &&
    activeId != null &&
    String(publishedLive.sessionId) === String(activeId) &&
    publishedLive.total != null
      ? publishedLive
      : null;
  const liveStartMs = (() => {
    if (
      publishedLive &&
      activeId != null &&
      String(publishedLive.sessionId) === String(activeId) &&
      publishedLive.startedAt
    ) {
      const t = new Date(publishedLive.startedAt).getTime();
      if (Number.isFinite(t)) return t;
    }
    return liveStart;
  })();
  const lastTitle = useMemo(() => {
    const latest = (sessions || []).filter((x) => doneAt(x) != null).sort((a, b) => doneAt(b) - doneAt(a))[0];
    return latest ? sessionDisplayTitle(latest) : "";
  }, [sessions]);
  const lastTitleRef = useRef(lastTitle);
  useEffect(() => {
    lastTitleRef.current = lastTitle;
    arenaRef.current?.set({ savedName: lastTitle });
  }, [lastTitle]);

  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return undefined;
    if (activeId == null || !Number.isFinite(liveStartMs)) {
      arena.set({ live: null, rest: null });
      return undefined;
    }
    let sets = liveSets;
    const push = () =>
      arena.set({
        live: {
          startedAtMs: liveStartMs,
          sets,
          name: liveName,
          block:
            liveBlock?.total != null
              ? { done: liveBlock.logged ?? liveBlock.done ?? 0, total: liveBlock.total }
              : null,
        },
        rest: readRestRun(activeId),
      });
    push();
    const onRest = () => push();
    const onSignal = (event) => {
      if (event?.detail?.kind !== "set") return;
      sets += 1;
      push();
      arena.flash(220);
    };
    window.addEventListener(REST_TIMER_EVENT, onRest);
    window.addEventListener(SCENE_SIGNAL_EVENT, onSignal);
    return () => {
      window.removeEventListener(REST_TIMER_EVENT, onRest);
      window.removeEventListener(SCENE_SIGNAL_EVENT, onSignal);
    };
  }, [activeId, liveStartMs, liveSets, liveName, liveBlock]);

  useEffect(() => {
    const onSignal = (event) => {
      const arena = arenaRef.current;
      const kind = event?.detail?.kind;
      if (!arena) return;
      if (kind === "finish") {
        arena.set({ savedUntil: Date.now() + 5000, savedName: lastTitleRef.current });
        arena.flash(2000);
      } else if (kind === "rest") {
        arena.flash(300);
      } else if (kind === "rain") {
        // The crowns start at the top of what is on screen, below the desktop navbar.
        const r = canvasRef.current?.getBoundingClientRect();
        const top = parseFloat(document.documentElement.style.getPropertyValue("--arena-top")) || 0;
        arena.rain(r && r.height ? (top - r.top) / r.height : 0);
      } else if (kind === "lift") {
        arena.hold(true);
      } else if (kind === "drop") {
        arena.hold(false);
      }
    };
    window.addEventListener(SCENE_SIGNAL_EVENT, onSignal);
    return () => window.removeEventListener(SCENE_SIGNAL_EVENT, onSignal);
  }, []);

  const livePeek = activeId != null ? { sets: liveSets } : null;
  let peek = peekLine(place, facts, livePeek, weeks, here);
  if (cheer) peek = "LOG CHAMP";
  else if (place === "analytics") peek = `${stand.name || ANALYTICS_VIEW_LABELS[view]} · last ${weeks} weeks`;

  return (
    <>
      <div className="arena-spacer">
        <button
          ref={stageBtnRef}
          type="button"
          className="arena-stage"
          aria-label="Full view of the arena"
          aria-pressed={tour}
          data-no-tab-swipe={turns ? "" : undefined}
          onClick={(e) => {
            const st = stageRef.current;
            // A keyboard click (detail 0) always toggles.
            if (st?.swallow && e.detail !== 0) {
              st.swallow = false;
              return;
            }
            if (place === "analytics" && e.detail !== 0) {
              const r = canvasRef.current.getBoundingClientRect();
              const at = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
              const hit = view === "muscles" ? st?.arena.muscleAt(...at) : null;
              if (hit) {
                const muscle = muscleNamed(summary, hit);
                setArenaPick({ muscle: muscle === pick.muscle ? null : muscle });
                return;
              }
              // The gear does its rep and the view stays as it is; the room around it still toggles the full view.
              if (st?.arena.tapGear(st.arena.toWorld(...at))) return;
            }
            setArenaTour(!tour);
          }}
        >
          <canvas ref={canvasRef} className="arena-stage__canvas" aria-hidden="true" />
        </button>
        <span ref={probeRef} className="arena-probe" aria-hidden="true" />
        <span ref={stripProbeRef} className="arena-probe arena-probe--strip" aria-hidden="true" />
      </div>
      <canvas ref={stripRef} className="arena-strip" aria-hidden="true" onClick={() => setArenaTour(true)} />
      {tour ? (
        <button type="button" className="arena-peek" onClick={() => setArenaTour(false)}>
          {peek}
        </button>
      ) : null}
    </>
  );
}
