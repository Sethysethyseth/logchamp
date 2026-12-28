import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useActiveSession } from "../../context/ActiveSessionContext.jsx";
import { loadAnalyticsWeeks } from "../../lib/analyticsRangePref.js";
import { countCompleted, longestStreak, weekStreak } from "../../lib/profileStats.js";
import { daysBefore, workoutDay } from "../../lib/workoutDay.js";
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
import { muscleNamed, blockStand, platformFor } from "../../lib/arenaPlatform.js";
import { useGear } from "../../lib/customGear.js";
import {
  ARENA_RAIL_ROWS,
  ARENA_STRIP_SVH,
  arenaSize,
  stageRide,
  stripPlace,
  stripReveal,
} from "../../lib/arenaSheet.js";
import { ANALYTICS_VIEW_KEYS, ANALYTICS_VIEW_LABELS } from "../../lib/screenLayout.js";
import { noteArenaEdge, setArenaFoldRoom } from "../../lib/arenaFold.js";
import { followGlance, setGlanceRoom } from "../../lib/glance.js";
import { useTrainingPrefs } from "../../lib/trainingPrefs.js";
import { arenaTourHeld, setArenaTour, useArenaTour } from "../../lib/arenaTour.js";
import { REST_TIMER_EVENT, readRestRun } from "../../lib/restTimer.js";
import { TAB_SWIPE_EVENT } from "../../lib/tabSwipe.js";
import { SCENE_SIGNAL_EVENT } from "../../lib/sceneSignal.js";
import { sessionDisplayTitle } from "../../lib/sessionDisplay.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { CHEER_MS, createArena } from "./arenaEngine.js";
import { registerCrownBoard } from "../motion/crownIntroStore.js";
import { PixelCrown } from "../motion/PixelCrown.jsx";
import { useCrownThrow } from "../motion/useCrownThrow.js";
import "./arena.css";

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
    const at = workoutDay(session);
    if (at == null) continue;
    seats += 1;
    const dayAgo = daysBefore(midnight, at);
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
    return `${plural(facts.seats, "workout", "workouts")} logged · ${here.hung} of 3 milestones`;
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
  const fold = st.mode === "open" ? Math.ceil(st.geom.openPx - st.geom.stripPx) : 0;
  setArenaFoldRoom(fold, st.geom.openPx);
  setGlanceRoom(st.mode, fold);
}

/* A size from arenaSheet.js as the css height of the stage. */
function stageHeight(size) {
  if (size.mode === "tour") return `calc(${size.svh}svh - var(--arena-tour-gap) - var(--arena-top))`;
  if (size.mode === "rail") return `calc(${size.rows} * var(--arena-px, 4px))`;
  if (size.lift) return `max(${size.svh}svh, min(372px, 56svh))`; // short screens keep the board clear of the gear
  return `${size.svh}svh`;
}

/* Css px a press may wander and still count as a tap. */
const TAP_PX = 10;
/* Degrees the platform turns per css px of a sideways drag. */
const TURN_DEG = 0.6;

/* History's cat: tap it, or pick it up and let go. A finger that lands on it
   belongs to it until it lifts: no scroll, no tab swipe, no closer look. */
function bindCat(st, stage, canvas) {
  let hold = null;
  const at = (e) => {
    const r = canvas.getBoundingClientRect();
    return st.arena.toWorld((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  const down = (e) => {
    if (hold || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0) || !st.arena.onCat(at(e))) return;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, up: false };
    e.stopImmediatePropagation();
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };
  const move = (e) => {
    if (hold?.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    if (!hold.up && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < TAP_PX) return;
    if (!hold.up) st.arena.grabCat(at(e));
    hold.up = true;
    st.arena.dragCat(at(e));
  };
  const up = (e) => {
    if (hold?.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    if (hold.up) st.arena.dropCat();
    else if (e.type === "pointerup") st.arena.tapCat();
    hold = null;
    st.swallow = true; // the click after it is not a tap on the stage
  };
  // Not passive: this is what keeps the page still. The pages' own gestures listen further up.
  const touch = (e) => {
    if (!hold) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const all = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["touchstart", touch], ["touchmove", touch]];
  for (const [type, fn] of all) stage.addEventListener(type, fn, { passive: false });
  return () => all.forEach(([type, fn]) => stage.removeEventListener(type, fn));
}

/* Css px around a crown that still count as the crown. */
const CROWN_PAD = 10;

/** The crown under a press, as { id, x, y, w } in css px (top left and width), or null. */
function crownUnder(st, canvas, e) {
  if (prefersReducedMotion()) return null;
  for (const c of st.arena.crowns()) {
    const r = (c.strip ? st.strip : canvas).getBoundingClientRect();
    const at = { id: c.id, lit: c.lit, x: r.left + c.x * r.width, y: r.top + c.y * r.height, w: c.w * r.width };
    const h = (at.w * 6) / 9;
    const inX = e.clientX >= at.x - CROWN_PAD && e.clientX <= at.x + at.w + CROWN_PAD;
    if (inX && e.clientY >= at.y - CROWN_PAD && e.clientY <= at.y + h + CROWN_PAD) return at;
  }
  return null;
}

/* While a finger holds a crown, its touch is only the crown's: no scroll, no tab
   swipe, no pull, no cat (bound before those). Let go, the crown is on its own.
   On the stage and the strip themselves: the coin around them has no box, and a
   browser only lets a touch be stopped where a listener's own box is. */
function bindCrownTouch(st, places) {
  const touch = (e) => {
    if (!st.crownHeld) return;
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  };
  const up = () => {
    st.crownHeld = false;
  };
  for (const el of places) {
    el.addEventListener("touchstart", touch, { passive: false });
    el.addEventListener("touchmove", touch, { passive: false });
  }
  // the captured finger reports to the coin, not to the place it came down on
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  return () => {
    for (const el of places) {
      el.removeEventListener("touchstart", touch);
      el.removeEventListener("touchmove", touch);
    }
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
}

/* A mouse has no second finger to pinch with: it holds this long instead. */
const HOLD_MS = 480;

/* Look closer. Pinch out, or hold with a mouse, to zoom in there (it turns the full view on first);
   drag to look around; pinch in or tap to step back to where you were, unless
   the tap lands on the Log or on the platform's gear. On Analytics a sideways
   drag at 1x turns the platform (`st.turns`). A tap at 1x is left to the
   button's click. Returns the cleanup. */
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
    st.pinchedIn = !st.tour;
    setArenaTour(true);
    st.look(point);
  };
  const stepBack = () => {
    st.back();
    if (st.pinchedIn) setArenaTour(false); // the pinch opened the full view, so it goes too
    st.pinchedIn = false;
  };
  const down = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (ptrs.size === 0 && st.crownUnder(e)) return; // a finger on a crown takes the crown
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
    press = { x0: e.clientX, y0: e.clientY, from: st.arena.focus(), yaw: st.arena.yaw(), turning: false, held: false, moved: 0, point: at(e) };
    if (st.arena.zoomed()) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
    } else if (e.pointerType === "mouse") {
      hold = window.setTimeout(() => {
        if (!press || press.moved >= TAP_PX) return;
        press.held = true;
        st.swallow = true; // the click after it is not a tap on the stage
        zoomIn(press.point);
      }, HOLD_MS);
    }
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
        stepBack();
      }
      return;
    }
    if (!press) return;
    const dx = e.clientX - press.x0;
    const dy = e.clientY - press.y0;
    press.moved = Math.max(press.moved, Math.hypot(dx, dy));
    if (press.held) return;
    if (st.turns && !st.arena.zoomed()) {
      if (!press.turning && Math.abs(dx) >= TAP_PX && Math.abs(dx) > Math.abs(dy) * 1.3) {
        press.turning = true;
        st.swallow = true;
        try {
          stage.setPointerCapture(e.pointerId);
        } catch {
          /* already released */
        }
      }
      if (press.turning) st.arena.turn(press.yaw + dx * TURN_DEG);
      return;
    }
    if (!st.arena.zoomed()) return;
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
    if (!had || !p || p.held || !st.arena.zoomed()) return;
    // The Log or the gear answers a tap up close, anything else steps back.
    st.swallow = true;
    if (e.type === "pointerup" && p.moved < TAP_PX) {
      if (st.arena.tapLog(p.point)) st.onCheer();
      else if (!st.arena.tapGear(p.point)) stepBack();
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
const NO_PULL = 'input, textarea, select, [contenteditable="true"], [role="dialog"], [aria-modal="true"], [data-no-arena-pull], [data-throw]';

/* How far in a pull must be to stay in, of the way between the open room and the full view. */
const PULL_IN = 0.28;
/* Wheel: a pause this long starts a new push, and a push this many px long opens or closes. */
const WHEEL_GAP = 250;
const WHEEL_PX = 60;
const flickOf = (g, now) => {
  const [t0, y0] = g.trail[0] || [0, 0];
  const [t1, y1] = g.trail[g.trail.length - 1] || [0, 0];
  return t1 - t0 > 0 && now - t1 < 120 ? (y1 - y0) / (t1 - t0) : 0;
};

/* The full view is the top of the page's scroll (Seth, Dec 22: scroll up and
   it opens, no tap to open it or to get back). The sheet's edge follows the
   finger past the open room to the full view and back:
   - a drag that scrolls an open page to its top keeps going into the room, in
     the same drag; one that starts at the top does too
   - pushing up brings the page back, and past its resting place it scrolls on
   - a fresh push of the wheel at the top opens it, one down closes it
   While the finger is down --arena-drag-h overrides the route's height with no
   transition; on release the same 440ms curve carries it to wherever it is
   going. Pages that fold to the strip or the rail have no full view; if one is
   showing it, an upward flick leaves. Returns the cleanup. */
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
  const busy = (el) => !el || arenaTourHeld() || st.arena.zoomed() || el.closest(NO_PULL) || document.body.style.overflow === "hidden";
  const start = (e) => {
    // A second finger lets go of a pull that had begun: it settles where that finger left it.
    if (g?.on) end(e);
    if (g) drop(g);
    g = null;
    if (e.touches.length !== 1) return;
    const el = e.target instanceof Element ? e.target : null;
    if (busy(el)) return;
    if (st.tour) {
      if (!el.closest(".arena-stage, .arena-peek, .arena-sheet")) return;
    } else if (st.mode !== "open" || !el.closest(".arena-spacer, .arena-strip, .arena-sheet")) {
      return;
    }
    const t = e.touches[0];
    window.clearTimeout(settle);
    // `carried`: the drag began further down the page and scrolls it first.
    g = { id: t.identifier, x0: t.clientX, y0: t.clientY, fromTour: st.tour, carried: window.scrollY > 0, on: false, h: 0, trail: [], el };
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
    if (!g.on && g.carried && window.scrollY > 0) {
      if (e.defaultPrevented) {
        drop(g);
        g = null;
        return;
      }
      // still the page's own scroll; the pull starts where it runs out
      g.x0 = t.clientX;
      g.y0 = t.clientY;
      return;
    }
    const dx = t.clientX - g.x0;
    const dy = t.clientY - g.y0;
    if (!g.on) {
      if (Math.hypot(dx, dy) < SWIPE_SLOP) return;
      const mine = (g.fromTour ? dy < 0 : dy > 0) && Math.abs(dy) > Math.abs(dx) * 1.3;
      if (!mine || e.defaultPrevented || st.arena.zoomed() || (!g.fromTour && window.scrollY > 0)) {
        if (g.carried && !e.defaultPrevented) return; // the page may come back to its top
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
      g.at = g.h = g.fromTour ? g.hi : g.lo;
      st.arena.show(0); // the rows the pull uncovers
      st.swallow = true; // this touch is a swipe, not a tap
      if (g.track) {
        root.dataset.arenaDrag = "";
        root.style.setProperty("--arena-drag-h", `${g.h}px`);
        // The page comes back under the finger, not after it.
        if (g.fromTour) setArenaTour(false);
      }
    }
    const ours = e.cancelable;
    if (ours) e.preventDefault();
    g.trail.push([e.timeStamp, t.clientY]);
    if (g.trail.length > 6) g.trail.shift();
    if (!g.track) return;
    // Where the sheet's edge belongs. A page the browser is scrolling itself has already moved by scrollY.
    g.at = (g.fromTour ? g.hi : g.lo) + dy - g.dy0;
    g.h = Math.max(g.lo, Math.min(g.hi, ours ? g.at : g.at + window.scrollY));
    root.style.setProperty("--arena-drag-h", `${g.h}px`);
    // Past the open room the same push scrolls the page.
    if (ours) window.scrollTo(0, Math.max(0, g.lo - g.at));
  };
  const end = (e) => {
    const was = g;
    g = null;
    if (!was) return;
    drop(was);
    if (!was.on) return;
    const v = flickOf(was, e.timeStamp);
    const cancelled = e.type === "touchcancel";
    if (!was.track) {
      const last = was.trail[was.trail.length - 1]?.[1] ?? was.y0;
      if (!cancelled && was.fromTour && (v < -FLICK || last - was.y0 < -48)) setArenaTour(false);
      return;
    }
    const at = (was.h - was.lo) / (was.hi - was.lo);
    let toTour = was.fromTour ? at > 1 - PULL_IN : at > PULL_IN;
    if (cancelled) toTour = was.fromTour && at > 0;
    // A quick scroll that only just reached the top is not a pull.
    else if (Math.abs(v) > FLICK && at > (was.carried ? 0.1 : 0)) toTour = v > 0;
    // Hand the edge to the stage's own transition, from where the finger left it.
    delete root.dataset.arenaDrag;
    void stage.offsetHeight;
    root.style.setProperty("--arena-drag-h", `${toTour ? was.hi : was.lo}px`);
    setArenaTour(toTour);
    if (at <= 0 && v < -FLICK && window.scrollY > 0) {
      // the page glides on the way a flicked page does
      window.scrollTo({ top: window.scrollY - v * 260, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
    settle = window.setTimeout(clear, SETTLE_MS);
  };

  let push = { at: -1e9, dy: 0, top: false };
  const wheel = (e) => {
    const fresh = e.timeStamp - push.at > WHEEL_GAP;
    push.at = e.timeStamp;
    // Only a push that began at the top counts, so scrolling up a page stops there.
    if (fresh) push = { at: e.timeStamp, dy: 0, top: window.scrollY <= 0 };
    if (e.ctrlKey || !push.top || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const el = e.target instanceof Element ? e.target : null;
    if (busy(el) || (!st.tour && st.mode !== "open")) return;
    for (let n = el; n && n !== document.body; n = n.parentElement) if (n.scrollTop > 0) return;
    push.dy += e.deltaY * (e.deltaMode === 1 ? 20 : 1);
    if (st.tour ? push.dy < WHEEL_PX : push.dy > -WHEEL_PX) return;
    push.top = false; // one change a push
    setArenaTour(!st.tour);
  };
  /* A link to another page (the nav) always lands on the page itself. A sideways swipe keeps the full view. */
  const link = (e) => {
    if (st.tour && e.target instanceof Element && e.target.closest("a[href]")) setArenaTour(false);
  };
  document.addEventListener("touchstart", start, { passive: true });
  document.addEventListener("wheel", wheel, { passive: true });
  document.addEventListener("click", link, true); // before the nav redraws the icon that was tapped
  return () => {
    st.clearDrag();
    document.removeEventListener("touchstart", start);
    document.removeEventListener("wheel", wheel);
    document.removeEventListener("click", link, true);
  };
}

/**
 * Arena view (beta). The stage sits in the page flow above the sheet and
 * moves with the sheet's top edge as one piece: the window scroll carries
 * both, and `position: sticky` holds the stage at strip height. A route's
 * size change grows or shrinks the spacer the stage is anchored to, so the
 * room can never move against the sheet's edge. Nothing inside a page has to know the arena exists.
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
  const { sessions, activeSession, lastRefreshAt } = useActiveSession();
  const activeId = activeSession?.id ?? null;
  const [place, facet] = placeFor(pathname, activeId);
  const live = activeId != null;
  const restOn = useTrainingPrefs().restTimer?.enabled !== false;
  const size = arenaSize({ pathname, search, tour, live, activeId, restOn });
  /* Where this route's stage rests once the full view ends (the swipe's other end). */
  const rest = tour ? arenaSize({ pathname, search, tour: false, live, activeId, restOn }) : size;
  const toStrip = stripPlace({ pathname, live, activeId, restOn });
  /* The working pages (live Home, the live logger): leaving one fades and
     opens the next page at the top (RouteTransition reads this). */
  const working = live && (pathname === "/" || pathname === `/sessions/${activeId}`);
  /* The crowns drawn in the room (the board's, and the one on Profile's shelf):
     a press on one swaps in an element in the same place, and that one is thrown. */
  const stampRef = useRef(null);
  const coinRef = useCrownThrow(true, {
    canGrab: (e) => {
      const st = stageRef.current;
      const onRoom = e.target === stageBtnRef.current || e.target === canvasRef.current || e.target === stripRef.current;
      const at = st && onRoom ? st.crownUnder(e) : null;
      const toy = coinRef.current?.querySelector("[data-crown]");
      if (!at || !toy) return false;
      toy.dataset.of = at.id;
      toy.toggleAttribute("data-lit", Boolean(at.lit));
      toy.style.left = `${at.x}px`;
      toy.style.top = `${at.y}px`;
      toy.style.width = `${at.w}px`;
      st.crownHeld = true;
      st.swallow = true; // the click after it is not a tap on the stage
      return true;
    },
    onPlay: (on) => {
      const toy = coinRef.current?.querySelector("[data-crown]");
      arenaRef.current?.crownAway(on ? toy?.dataset.of || "board" : "");
      if (!on) arenaRef.current?.flash(260); // it is back
    },
  });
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
      pinchedIn: false, // the closer look opened the full view
      swallow: false, // the next click ends a gesture and is not a tap
      crownHeld: false, // a finger has one of the room's crowns
      crownUnder: (e) => crownUnder(st, canvas, e),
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
    const unbindCrown = bindCrownTouch(st, [stage, stripRef.current]);
    const unbindCat = bindCat(st, stage, canvas); // before the others: a finger on the cat is only the cat's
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
    const unfollow = followGlance();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      offBoard();
      unbindCrown();
      unbindCat();
      unbindLook();
      unbindSwipe();
      unfollow();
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
  }, [coinRef]);

  /* The stage's height belongs to the route (or the full view); the sheet starts below it. */
  const height = stageHeight(size);
  const restHeight = stageHeight(rest);
  /* Leaving a tab: remember how much of its room was showing, so the next
     page arrives with the same (lib/arenaFold.js). Runs before the effect
     below, while the geometry and the mode are still the old route's. */
  const leftPathRef = useRef(pathname);
  useLayoutEffect(() => {
    const st = stageRef.current;
    if (leftPathRef.current === pathname) return;
    leftPathRef.current = pathname;
    // A swipe still settling belongs to the page being left.
    st?.clearDrag();
    if (!st) return;
    if (st.mode === "strip") noteArenaEdge(st.geom.stripPx); // Home with a workout running
    if (st.mode === "tour") noteArenaEdge(Infinity);
    if (st.mode !== "open") return;
    noteArenaEdge(window.scrollY <= 0 ? Infinity : Math.max(st.geom.stripPx, st.geom.openPx - window.scrollY));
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
  const onBlock = Boolean(analytics && "block" in analytics);
  const blockOpen = analytics?.block ?? null;
  const blockLift = analytics?.lift ?? null;
  const named = useMemo(
    () => (onBlock ? blockStand(blockOpen, blockLift) : platformFor(view, summary, pick)),
    [onBlock, blockOpen, blockLift, view, summary, pick]
  );
  const gear = useGear(named.gear ? named.name : ""); // one of your own exercises may stand on other gear than its name says
  const stand = useMemo(() => (named.gear ? { ...named, gear, key: `${named.key} ${gear}` } : named), [named, gear]);
  useEffect(() => {
    arenaRef.current?.set({ stand, unit });
  }, [stand, unit]);
  /* Gear and plates turn under a sideways drag; the figure faces you. */
  const rackNamed = place === "library" ? published.rack ?? null : null;
  const rackGear = useGear(rackNamed?.gear ? rackNamed.name : "");
  const rack = useMemo(() => (rackNamed?.gear ? { ...rackNamed, gear: rackGear, key: `${rackNamed.key} ${rackGear}` } : rackNamed), [rackNamed, rackGear]);
  useEffect(() => {
    if (place === "library") arenaRef.current?.set({ rack });
  }, [rack, place]);
  const turns = (place === "analytics" && Boolean(stand.gear || stand.plan)) || Boolean(rack?.gear || rack?.plan);
  useEffect(() => {
    if (stageRef.current) stageRef.current.turns = turns;
  }, [turns]);
  const kind = place === "library" ? (rack?.plan ? "plan" : rack?.gear ?? "") : stand.gear ? "gear" : stand.plan ? "plan" : "";
  useEffect(() => {
    arenaRef.current?.turn(0); // something else on the platform, or another place, faces front
  }, [kind, place]);

  const block = useMemo(() => blockBoard(published.block), [published.block]);
  useEffect(() => {
    arenaRef.current?.set({ block });
  }, [block]);

  const workoutsKnown = lastRefreshAt > 0;
  const blockKnown = published.block !== undefined;
  useEffect(() => {
    arenaRef.current?.set({ workoutsKnown, blockKnown });
  }, [workoutsKnown, blockKnown]);

  /* History follows the workout you have open; with none, the newest fan. */
  const selectedId = selectedIdFor(pathname, activeId);
  const seat = useMemo(() => seatIndex(sessions, selectedId), [sessions, selectedId]);
  const selected = useMemo(() => {
    if (selectedId == null) return null;
    const session = (sessions || []).find((x) => String(x?.id) === selectedId && workoutDay(x) != null);
    return session ? { title: sessionDisplayTitle(session), completedAt: new Date(workoutDay(session)).toISOString() } : null;
  }, [sessions, selectedId]);
  const spot = useMemo(() => seatSpot(sessions, selectedId, midnight), [sessions, selectedId, midnight]);
  useEffect(() => {
    arenaRef.current?.set({ spot });
  }, [spot]);

  const streak = useMemo(() => weekStreak(sessions, new Date(midnight - 1)), [sessions, midnight]);
  const workoutCount = useMemo(() => countCompleted(sessions), [sessions]);
  useEffect(() => {
    arenaRef.current?.set({ streak, bestStreak: longestStreak(sessions) });
  }, [streak, sessions]);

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
    const latest = (sessions || []).filter((x) => x?.completedAt).sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))[0]; // the one just saved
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
    let stampTimer = 0;
    const onSignal = (event) => {
      const arena = arenaRef.current;
      const kind = event?.detail?.kind;
      if (!arena) return;
      if (kind === "finish") {
        arena.set({ savedUntil: Date.now() + 5000, savedName: lastTitleRef.current });
        arena.flash(2000);
      } else if (kind === "stamp") {
        /* A finished workout whose own stamp is off the screen (StartWorkoutHero):
           it lands on the board, which reads SAVED, instead - once the camera
           stands still, and not at all if that takes longer than SAVED is up. */
        if (prefersReducedMotion()) return;
        const land = (triesLeft) => {
          if (window.location.pathname !== "/") return; // you left Home: that board is not the one that says SAVED
          const at = arena.crowns().find((c) => c.id === "board" && !c.strip);
          const stamp = stampRef.current;
          if (!stamp) return;
          if (!at) {
            if (triesLeft > 0) stampTimer = window.setTimeout(() => land(triesLeft - 1), 100);
            return;
          }
          stamp.style.cssText = `left:${at.x * 100}%;top:${at.y * 100}%;width:${at.w * 100}%`;
          stamp.toggleAttribute("data-lit", Boolean(at.lit));
          stamp.dataset.on = "";
          arena.crownAway("board");
        };
        window.clearTimeout(stampTimer);
        land(25);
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
    return () => {
      window.clearTimeout(stampTimer);
      window.removeEventListener(SCENE_SIGNAL_EVENT, onSignal);
    };
  }, []);

  const livePeek = activeId != null ? { sets: liveSets } : null;
  let peek = peekLine(place, facts, livePeek, weeks, here);
  if (cheer) peek = "LOG CHAMP";
  else if (place === "analytics" && onBlock) {
    peek = blockOpen ? `${stand.name || blockOpen.run.name} · week ${blockOpen.run.currentWeek} of ${blockOpen.run.weeksTotal}` : "Your block";
  } else if (place === "analytics") peek = `${stand.name || ANALYTICS_VIEW_LABELS[view]} · last ${weeks} weeks`;

  return (
    <div ref={coinRef} className="arena-coin">
      {/* first in here: the throw takes the first crown it finds, and the stamp below is one too */}
      <PixelCrown className="arena-crown" art="board" />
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
            // The keyboard has no swipe: Enter opens and closes the full view. A tap never does.
            if (e.detail === 0) {
              setArenaTour(!tour);
              return;
            }
            if (st?.swallow) {
              st.swallow = false;
              return;
            }
            if (place === "analytics" || place === "library") {
              const r = canvasRef.current.getBoundingClientRect();
              const at = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
              const hit = place === "analytics" && view === "muscles" ? st?.arena.muscleAt(...at) : null;
              if (hit) {
                const muscle = muscleNamed(summary, hit);
                setArenaPick({ muscle: muscle === pick.muscle ? null : muscle });
                return;
              }
              st?.arena.tapGear(st.arena.toWorld(...at)); // the gear does a rep
            }
          }}
        >
          <canvas ref={canvasRef} className="arena-stage__canvas" aria-hidden="true" />
          <span
            ref={stampRef}
            className="arena-stamp"
            aria-hidden="true"
            onAnimationEnd={(e) => {
              if (e.animationName !== "arena-stamp-spark") return; // the sparks end last
              delete stampRef.current.dataset.on;
              arenaRef.current?.crownAway("");
            }}
          >
            <PixelCrown art="board" />
            <span className="arena-stamp__sparks">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          </span>
        </button>
        <span ref={probeRef} className="arena-probe" aria-hidden="true" />
        <span ref={stripProbeRef} className="arena-probe arena-probe--strip" aria-hidden="true" />
      </div>
      <canvas ref={stripRef} className="arena-strip" aria-hidden="true" />
      {tour ? (
        <button type="button" className="arena-peek" onClick={() => setArenaTour(false)}>
          {peek}
        </button>
      ) : null}
    </div>
  );
}
