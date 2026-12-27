import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { insertLine, joinLine, pickTarget, removeId } from "../../lib/homeBoard.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { sceneSignal } from "../../lib/sceneSignal.js";

/**
 * Carry a Home card anywhere (behaviour from
 * docs/design/mocks/customize-free). Pointer events drive it; per-frame
 * work writes styles straight to the cells, and React state (`drag`) only
 * changes when the target does. No frame loop runs at rest.
 *
 * `api` (read at event time): { editing, lines on screen, locked, tall,
 * noJoin, enterEdit(), leaveEdit(), commit(lines, movedId) }.
 */

const HOLD_VIEW_MS = 450;
const HOLD_EDIT_MS = 200;
/* On a page of charts, a hold on the chart itself is for reading it. */
const READING = ".analytics-chart-body, .table-scroll";
const INTERACTIVE = 'a, button, input, textarea, select, label, summary, [role="button"], [role="dialog"], [data-throw]';
const AT_REST = { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* One spring step for s[axis] toward `to`; true while it still moves. */
function step(s, axis, to, k, damp, dt) {
  const v = `v${axis}`;
  s[v] += ((to - s[axis]) * k - s[v] * damp) * dt;
  s[axis] += s[v] * dt;
  return Math.abs(to - s[axis]) > 0.3 || Math.abs(s[v]) > 4;
}

const paint = (el, s) => {
  el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) rotate(${s.r}deg)`;
};

const cellsOf = (board) => [...(board?.querySelectorAll(":scope > [data-cell]") || [])];
const cellOf = (board, id) => board?.querySelector(`:scope > [data-cell="${id}"]`);

/* Where the card would sit if it were put back. */
function originTarget(lines, id) {
  const i = lines.findIndex((line) => line.includes(id));
  if (lines[i].length > 1) return { kind: "pair", at: i, side: lines[i][0] === id ? "l" : "r" };
  return { kind: "row", at: i };
}

export function useBoardDrag({ boardRef, zoneRef, api }) {
  const [drag, setDrag] = useState(null);
  const apiRef = useRef(api);
  const press = useRef(null);
  const run = useRef(null);
  const springs = useRef(new Map());
  const snap = useRef(null);
  const raf = useRef(0);
  const last = useRef(0);
  const tickRef = useRef(null);

  useLayoutEffect(() => {
    apiRef.current = api;
  });

  const wake = useCallback(() => {
    if (raf.current) return;
    last.current = performance.now();
    raf.current = window.requestAnimationFrame(tickRef.current);
  }, []);

  /** Call before a change of layout: cards spring from where they are now. */
  const flip = useCallback(() => {
    const board = boardRef.current;
    const d = run.current;
    const at = new Map();
    for (const el of cellsOf(board)) {
      const id = el.dataset.cell;
      if (d?.id === id) {
        at.set(id, { centre: true, x: d.x + d.w / 2, y: d.y + el.offsetHeight / 2, vx: d.vx, vy: d.vy, r: d.r });
      } else {
        const s = springs.current.get(id) || AT_REST;
        at.set(id, { x: el.offsetLeft + s.x, y: el.offsetTop + s.y });
      }
    }
    snap.current = at;
  }, [boardRef]);

  const end = useCallback(
    (cancel) => {
      const d = run.current;
      if (!d) return;
      if (!cancel) tickRef.current.follow();
      flip();
      run.current = null;
      sceneSignal("drop");
      setDrag(null);
      const to = d.to;
      if (cancel || !to || to.kind === "locked") return;
      const { lines, commit } = apiRef.current;
      if (to.kind === "hide") commit(removeId(lines, d.id), d.id);
      else if (to.kind === "row") commit(insertLine(lines, d.id, to.at), d.id);
      else commit(joinLine(lines, d.id, to.at, to.side), d.id);
    },
    [flip]
  );

  const lift = useCallback(
    (p) => {
      const board = boardRef.current;
      const cell = cellOf(board, p.id);
      if (!cell) return;
      const { editing, tall, enterEdit } = apiRef.current;
      if (tall && !editing) {
        navigator.vibrate?.(10);
        enterEdit(p.id);
        return;
      }
      const br = board.getBoundingClientRect();
      const cr = cell.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(board).columnGap) || 0;
      flip();
      run.current = {
        id: p.id,
        pointerId: p.pointerId,
        cx: p.cx,
        cy: p.cy,
        gx: clamp((p.x - cr.left) / cr.width, 0.1, 0.9),
        gy: clamp((p.y - cr.top) / cr.height, 0.1, 0.9),
        w: tall ? br.width : (br.width - gap) / 2,
        h: cr.height,
        x: cr.left - br.left,
        y: cr.top - br.top,
        vx: 0,
        vy: 0,
        r: 0,
        vr: 0,
        boxes: null,
        to: null,
        key: "",
        moved: false,
      };
      try {
        cell.setPointerCapture(p.pointerId);
      } catch {
        /* the pointer is already gone */
      }
      navigator.vibrate?.(10);
      sceneSignal("lift");
      /* Hold the page's height before the card leaves the grid, or a page
         scrolled to its end jumps under the finger. */
      board.style.minHeight = `${br.height}px`;
      enterEdit(p.id);
      setDrag({ id: p.id, to: null });
    },
    [boardRef, flip]
  );

  /* The frame loop. `follow` moves the carried card's goal and picks the target. */
  useEffect(() => {
    const follow = () => {
      const d = run.current;
      const board = boardRef.current;
      if (!d?.boxes || !board) return;
      const br = board.getBoundingClientRect();
      d.tx = d.cx - br.left - d.gx * d.w;
      d.ty = d.cy - br.top - d.gy * d.h;
      const { lines, locked } = apiRef.current;
      const z = zoneRef.current?.getBoundingClientRect();
      const over =
        z && d.cy > z.top - 14 && d.cy < z.bottom + 40 && d.cx > z.left - 10 && d.cx < z.right + 10;
      /* Over the zone the card hovers above the dock instead of behind it. */
      if (over) d.ty = Math.min(d.ty, z.top - br.top - d.h * 0.85);
      let to;
      if (over && locked.includes(d.id)) to = { ...originTarget(lines, d.id), kind: "locked" };
      else if (over) to = { kind: "hide" };
      else if (!d.moved) to = originTarget(lines, d.id);
      else to = pickTarget(d.boxes, d.cx + window.scrollX, d.cy + window.scrollY);
      const key = `${to.kind}:${to.at}:${to.side}`;
      if (key === d.key) return;
      if (d.key) navigator.vibrate?.(4);
      d.key = key;
      d.to = to;
      flip();
      setDrag({ id: d.id, to });
    };

    /* Near the folded room at the top, or the dock at the bottom, the page scrolls. */
    const scrollEdge = (dt) => {
      const d = run.current;
      if (!d.moved || d.to?.kind === "hide" || d.to?.kind === "locked") return;
      const strip = document.querySelector(".arena-strip")?.getBoundingClientRect();
      const top = Math.max(0, strip && strip.height && strip.top < 80 ? strip.bottom : 0) + 56;
      const zone = zoneRef.current?.getBoundingClientRect();
      const bottom = (zone ? zone.top : window.innerHeight) - 48;
      const v = d.cy < top ? d.cy - top : d.cy > bottom ? d.cy - bottom : 0;
      if (v) window.scrollBy(0, clamp(v * 9, -700, 700) * dt);
    };

    const tick = (now) => {
      raf.current = 0;
      let left = Math.min(40, Math.max(0, now - last.current)) / 1000;
      last.current = now;
      const board = boardRef.current;
      const d = run.current;
      const calm = prefersReducedMotion();
      if (d?.boxes) {
        scrollEdge(left);
        follow();
      }
      while (left > 0) {
        const dt = Math.min(0.008, left);
        left -= dt;
        if (d?.boxes && d.tx != null && !calm) {
          step(d, "x", d.tx, 1100, 58, dt);
          step(d, "y", d.ty, 1100, 58, dt);
          step(d, "r", clamp(d.vx * 0.006, -7, 7), 260, 18, dt);
        }
        for (const [id, s] of springs.current) {
          const moving = [
            step(s, "x", 0, 300, 27, dt),
            step(s, "y", 0, 300, 27, dt),
            step(s, "r", 0, 260, 18, dt),
          ].some(Boolean);
          if (!moving) {
            springs.current.delete(id);
            const el = cellOf(board, id);
            if (el) {
              el.style.transform = "";
              delete el.dataset.settling;
            }
          }
        }
      }
      if (d?.boxes) {
        if (calm && d.tx != null) Object.assign(d, { x: d.tx, y: d.ty, r: 0 });
        const el = cellOf(board, d.id);
        if (el) paint(el, d);
      }
      for (const [id, s] of springs.current) {
        const el = cellOf(board, id);
        if (el) paint(el, s);
      }
      /* Not "did anything move this frame": the first frame can carry the same
         timestamp as wake(), with no time to step. */
      const busy = Boolean(d?.boxes) || springs.current.size > 0;
      if (busy && !raf.current) raf.current = window.requestAnimationFrame(tick);
    };
    tick.follow = follow;
    tickRef.current = tick;
    return () => {
      window.cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [boardRef, zoneRef, flip]);

  /* After React has laid the board out: size the carried card, measure the
     resting lines once, and set the springs going. */
  useLayoutEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    const d = run.current;
    const before = snap.current;
    snap.current = null;

    for (const el of cellsOf(board)) {
      const carried = d?.id === el.dataset.cell;
      if (carried) {
        el.style.width = `${d.w}px`;
        springs.current.delete(d.id);
        delete el.dataset.settling;
        paint(el, d);
        d.h = el.offsetHeight;
        continue;
      }
      if (el.style.width) el.style.width = "";
      const from = before?.get(el.dataset.cell);
      if (!from) continue;
      const s = { ...AT_REST };
      if (from.centre) {
        s.x = from.x - (el.offsetLeft + el.offsetWidth / 2);
        s.y = from.y - (el.offsetTop + el.offsetHeight / 2);
        Object.assign(s, { vx: from.vx, vy: from.vy, r: from.r });
        el.dataset.settling = "";
      } else {
        const old = springs.current.get(el.dataset.cell);
        s.x = from.x - el.offsetLeft;
        s.y = from.y - el.offsetTop;
        if (old) Object.assign(s, { vx: old.vx, vy: old.vy, r: old.r, vr: old.vr });
      }
      if (prefersReducedMotion() || (!s.x && !s.y && !s.r && !from.centre)) {
        springs.current.delete(el.dataset.cell);
        el.style.transform = "";
        delete el.dataset.settling;
      } else {
        springs.current.set(el.dataset.cell, s);
        paint(el, s);
      }
    }

    if (!d) {
      board.style.minHeight = "";
    } else if (!d.boxes && drag && !drag.to) {
      const br = board.getBoundingClientRect();
      const { lines, noJoin } = apiRef.current;
      d.boxes = removeId(lines, d.id).map((line) => {
        const els = line.map((id) => cellOf(board, id)).filter(Boolean);
        const left = Math.min(...els.map((el) => el.offsetLeft));
        const top = Math.min(...els.map((el) => el.offsetTop));
        return {
          left: br.left + window.scrollX + left,
          top: br.top + window.scrollY + top,
          width: Math.max(...els.map((el) => el.offsetLeft + el.offsetWidth)) - left,
          height: Math.max(...els.map((el) => el.offsetTop + el.offsetHeight)) - top,
          joinable: line.length === 1 && !noJoin.includes(line[0]) && !noJoin.includes(d.id),
        };
      });
    }
    if (d || springs.current.size) wake();
  });

  /* A resize moves every resting line: measure them again. */
  useEffect(() => {
    const onResize = () => {
      const d = run.current;
      if (!d) return;
      const board = boardRef.current;
      const gap = parseFloat(getComputedStyle(board).columnGap) || 0;
      d.w = apiRef.current.tall ? board.clientWidth : (board.clientWidth - gap) / 2;
      d.boxes = null;
      d.key = "";
      setDrag({ id: d.id, to: null });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [boardRef]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;

    const unpress = () => {
      if (press.current) window.clearTimeout(press.current.timer);
      press.current = null;
    };
    const liftPress = () => {
      const p = press.current;
      unpress();
      if (p) lift(p);
    };

    const down = (e) => {
      if (e.button > 0 || !e.isPrimary || run.current) return;
      unpress();
      const el = e.target instanceof Element ? e.target : null;
      if (!el || el.closest(INTERACTIVE)) return;
      const cell = el.closest("[data-cell]");
      if (!cell) return;
      const { editing } = apiRef.current;
      if (!editing && el.closest(READING)) return;
      const mouse = e.pointerType === "mouse";
      const p = {
        id: cell.dataset.cell,
        pointerId: e.pointerId,
        mouse,
        x: e.clientX,
        y: e.clientY,
        cx: e.clientX,
        cy: e.clientY,
      };
      if (!editing || !mouse) p.timer = window.setTimeout(liftPress, editing ? HOLD_EDIT_MS : HOLD_VIEW_MS);
      press.current = p;
    };

    const move = (e) => {
      const p = press.current;
      if (p && e.pointerId === p.pointerId) {
        p.cx = e.clientX;
        p.cy = e.clientY;
        const dx = p.cx - p.x;
        const dy = p.cy - p.y;
        const { editing } = apiRef.current;
        // In edit mode a mouse drag or a sideways swipe cannot be a scroll.
        const now =
          editing &&
          (p.mouse ? Math.hypot(dx, dy) > 4 : Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.3);
        if (now) liftPress();
        else if (Math.hypot(dx, dy) > 8) unpress();
      }
      const d = run.current;
      if (d && e.pointerId === d.pointerId) {
        if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) > 0) d.moved = true;
        d.cx = e.clientX;
        d.cy = e.clientY;
        wake();
      }
    };
    const up = (e) => {
      if (press.current?.pointerId === e.pointerId) unpress();
      if (run.current?.pointerId === e.pointerId) end(false);
    };
    const cancel = (e) => {
      if (press.current?.pointerId === e.pointerId) unpress();
      if (run.current?.pointerId === e.pointerId) end(true);
    };
    const blur = () => {
      unpress();
      end(true);
    };
    const key = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (run.current) end(true);
      else if (apiRef.current.carrying.current) return; // another board on the page is mid-carry
      else if (apiRef.current.editing) apiRef.current.leaveEdit();
      else return;
      e.preventDefault();
    };
    /* Capture, on the board: runs before the tab swipe's and the room's own
       touchmove listeners, and both give up on a prevented move. */
    const touchmove = (e) => {
      if (run.current && e.cancelable) e.preventDefault();
    };
    const menu = (e) => {
      if (press.current || run.current || apiRef.current.editing) e.preventDefault();
    };

    board.addEventListener("pointerdown", down);
    board.addEventListener("touchmove", touchmove, { capture: true, passive: false });
    board.addEventListener("contextmenu", menu);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", key);
    return () => {
      unpress();
      board.removeEventListener("pointerdown", down);
      board.removeEventListener("touchmove", touchmove, { capture: true });
      board.removeEventListener("contextmenu", menu);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", key);
    };
  }, [boardRef, end, lift, wake]);

  /* Leaving the page mid-carry still lets go of the bar in the room. */
  useEffect(
    () => () => {
      if (run.current) sceneSignal("drop");
      run.current = null;
    },
    []
  );

  return { drag, flip, cancel: () => end(true) };
}
