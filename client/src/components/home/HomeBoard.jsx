import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import {
  hide,
  moveSideways,
  moveVertical,
  rejoin,
  removeId,
  restore,
  splitFull,
  toLines,
  toRows,
} from "../../lib/homeBoard.js";
import { setHomeLayout } from "../../lib/layoutPref.js";
import { HOME_SECTIONS, resolveLayout } from "../../lib/screenLayout.js";
import { useArenaTour } from "../../lib/arenaTour.js";
import { GlyphIcon } from "../GlyphIcon.jsx";
import { HomeMap } from "./HomeMap.jsx";
import { useBoardDrag } from "./useBoardDrag.js";
import "../../styles/home-board.css";

const NAME = Object.fromEntries(HOME_SECTIONS.map((s) => [s.id, s.label]));
const LOCKED = HOME_SECTIONS.filter((s) => s.locked).map((s) => s.id);
const BLANK_LINE = { upnext: "Shows while a block runs" };
const ARROWS = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };

/* Cell order and width on screen: the lines themselves at rest; while a
   card is carried, the resting lines with a slot where it would land. */
function arrange(lines, rows, drag, blank) {
  const place = new Map();
  let slot = null;
  let list = lines;
  if (drag) {
    list = removeId(lines, drag.id);
    const to = drag.to;
    if (to?.kind === "locked") list = lines.map((l) => l.map((id) => (id === drag.id ? "slot" : id)));
    else if (to?.kind === "row") list = [...list.slice(0, to.at), ["slot"], ...list.slice(to.at)];
    else if (to?.kind === "pair") {
      list = list.map((line, i) => {
        if (i !== to.at) return line;
        return to.side === "l" ? ["slot", ...line] : [...line, "slot"];
      });
    }
  }
  const halves = new Set(
    list.filter((line) => line.filter((id) => !blank.has(id)).length > 1).flat()
  );
  /* Order as it would be saved, so hidden cards sit where they will land. */
  const landed = drag ? list.map((l) => l.map((id) => (id === "slot" ? drag.id : id))) : list;
  toRows(landed, rows, drag?.id).forEach(({ id }, order) => {
    if (id !== drag?.id) place.set(id, { order, half: halves.has(id) });
    else if (list.flat().includes("slot")) slot = { order, half: halves.has("slot") };
  });
  return { place, slot };
}

/**
 * Home's sections, arranged by hand. One flat list of keyed cells in a
 * two-column grid, so a move never remounts a section (no refetch).
 * `renderSection(id)` may render nothing: the cell then takes no space.
 */
export function HomeBoard({ rows, renderSection, upNextMode, live }) {
  const location = useLocation();
  const navigate = useNavigate();
  const tour = useArenaTour();
  const boardRef = useRef(null);
  const zoneRef = useRef(null);
  const focusNext = useRef(null);
  const mates = useRef(new Map());
  const [editing, setEditing] = useState(() => Boolean(location.state?.editHome));
  const [undo, setUndo] = useState([]);
  const [empty, setEmpty] = useState(() => new Set());
  const [said, setSaid] = useState("");
  const [back, setBack] = useState(null);

  const noJoin = live ? ["start"] : [];
  const { lines, splits } = splitFull(toLines(rows), noJoin);

  function save(next) {
    if (JSON.stringify(next) === JSON.stringify(rows)) return;
    setUndo((stack) => [...stack, rows]);
    setHomeLayout(next);
    setBack(null);
  }
  function commit(nextLines, moved) {
    /* A card hidden out of a pair remembers its partner for the way back. */
    if (!nextLines.flat().includes(moved)) {
      const pair = toLines(rows).find((line) => line.length > 1 && line.includes(moved));
      if (pair) {
        mates.current.set(moved, { id: pair.find((x) => x !== moved), side: pair[0] === moved ? "l" : "r" });
      } else mates.current.delete(moved);
    }
    save(toRows(rejoin(nextLines, splits), rows, moved));
  }

  function enterEdit() {
    if (editing) return;
    setUndo([]);
    setEditing(true);
  }
  function leaveEdit() {
    flip();
    setEditing(false);
    setUndo([]);
    setSaid("");
    setBack(null);
  }

  const { drag, flip, cancel } = useBoardDrag({
    boardRef,
    zoneRef,
    api: { editing, lines, noJoin, locked: LOCKED, enterEdit, leaveEdit, commit },
  });

  /* Appearance > "Edit Home" lands here with a note in the history entry. */
  useEffect(() => {
    if (location.state?.editHome) navigate("/", { replace: true, state: {} });
  }, [location.state, navigate]);

  /* Which sections are showing nothing right now (some load late). */
  useLayoutEffect(() => {
    const board = boardRef.current;
    const read = () => {
      const next = [...board.querySelectorAll(":scope > [data-cell] > .hb-content")]
        .filter((el) => el.childElementCount === 0)
        .map((el) => el.parentElement.dataset.cell);
      setEmpty((prev) =>
        prev.size === next.length && next.every((id) => prev.has(id)) ? prev : new Set(next)
      );
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(board, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [rows]);

  /* A card moved by keyboard is re-inserted in the page: give it focus back. */
  useLayoutEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    focusNext.current = null;
    document.querySelector(want)?.focus();
  });

  function change(nextLines, moved) {
    flip();
    commit(nextLines, moved);
  }

  function hideCard(id) {
    focusNext.current = `[data-add="${id}"]`;
    change(hide(lines, id, LOCKED), id);
    setSaid(`${NAME[id]} hidden`);
  }

  function showCard(id) {
    focusNext.current = `[data-cell="${id}"]`;
    flip();
    save(restore(rows, id, mates.current.get(id)));
    setBack(id);
    setSaid(`${NAME[id]} is back`);
  }

  function onKeyDown(e, id) {
    if (!editing || drag || e.target !== e.currentTarget) return;
    if ((e.key === "Delete" || e.key === "Backspace") && !LOCKED.includes(id)) {
      e.preventDefault();
      hideCard(id);
      return;
    }
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    const sideways = e.key === "ArrowLeft" || e.key === "ArrowRight";
    const next = sideways ? moveSideways(lines, id, dir, noJoin) : moveVertical(lines, id, dir);
    if (JSON.stringify(next) === JSON.stringify(lines)) {
      setSaid(`${NAME[id]} cannot move that way`);
      return;
    }
    focusNext.current = `[data-cell="${id}"]`;
    change(next, id);
    const i = next.findIndex((line) => line.includes(id));
    const other = next[i].find((x) => x !== id);
    setSaid(
      other
        ? `${NAME[id]} ${next[i][0] === id ? "left" : "right"} of ${NAME[other]}, line ${i + 1}`
        : `${NAME[id]} on line ${i + 1} of ${next.length}`
    );
  }

  function undoLast() {
    const prev = undo[undo.length - 1];
    if (!prev) return;
    flip();
    setUndo(undo.slice(0, -1));
    setHomeLayout(prev);
    setBack(null);
    setSaid("Undone");
  }

  function reset() {
    flip();
    save(resolveLayout(HOME_SECTIONS, null));
    setSaid("Home reset");
  }

  const blank = editing ? new Set() : empty;
  const { place, slot } = arrange(lines, rows, drag, blank);
  /* While editing, a hidden card leaves a strip in its place. It is the same
     cell, so it springs there; its section is not mounted. */
  const cells = editing
    ? toRows(lines, rows).map((r) => ({ id: r.id, ghost: !r.on }))
    : lines.flat().map((id) => ({ id, ghost: false }));

  /* Desktop keeps Start | Up next side by side while each is on its own line. */
  const startAt = lines.findIndex((l) => l.length === 1 && l[0] === "start");
  const pairStart =
    !drag &&
    startAt >= 0 &&
    lines[startAt + 1]?.length === 1 &&
    lines[startAt + 1][0] === "upnext" &&
    cells[cells.findIndex((c) => c.id === "start") + 1].id === "upnext" &&
    (upNextMode === "card" || upNextMode === "placeholder");

  const dropState = drag?.to?.kind;

  return (
    <div
      className="hb"
      data-edit={editing ? "" : undefined}
      data-no-tab-swipe={editing ? "" : undefined}
      data-no-arena-pull={editing ? "" : undefined}
    >
      <div ref={boardRef} className="hb-board">
        {cells.map(({ id, ghost }) => {
          const at = place.get(id);
          if (ghost) {
            return (
              <div
                key={id}
                data-cell={id}
                className="hb-cell hb-cell--ghost"
                style={drag && at ? { order: at.order } : undefined}
              >
                <button
                  type="button"
                  className="hb-ghost"
                  data-add={id}
                  aria-label={`Show ${NAME[id]}`}
                  onClick={() => showCard(id)}
                >
                  <span className="hb-ghost__name">{NAME[id]}</span>
                  <span className="hb-ghost__state">Hidden</span>
                  <span className="hb-ghost__show">
                    <GlyphIcon name="plus" size={14} />
                    Show
                  </span>
                </button>
              </div>
            );
          }
          const carried = drag?.id === id;
          const cls = [
            "hb-cell",
            `hb-cell--${id}`,
            at?.half ? "hb-cell--half" : "",
            pairStart && (id === "start" || id === "upnext") ? "hb-cell--lg" : "",
            carried ? "hb-cell--carried" : "",
            carried && (dropState === "hide" || dropState === "locked") ? "hb-cell--over" : "",
            blank.has(id) ? "hb-cell--blank" : "",
            back === id ? "hb-cell--back" : "",
          ];
          return (
            <div
              key={id}
              data-cell={id}
              className={cls.filter(Boolean).join(" ")}
              style={drag && !carried ? { order: at.order } : undefined}
              tabIndex={editing ? 0 : undefined}
              role={editing ? "group" : undefined}
              aria-label={editing ? NAME[id] : undefined}
              onKeyDown={(e) => onKeyDown(e, id)}
            >
              <div className="hb-content" inert={editing}>
                {renderSection(id)}
              </div>
              {editing && empty.has(id) ? (
                <div className="hb-blank">
                  <strong>{NAME[id]}</strong>
                  <span>{BLANK_LINE[id] || "Nothing to show yet"}</span>
                </div>
              ) : null}
              {editing && !drag && !LOCKED.includes(id) ? (
                <button type="button" className="hb-minus" aria-label={`Hide ${NAME[id]}`} onClick={() => hideCard(id)}>
                  <i aria-hidden="true" />
                </button>
              ) : null}
            </div>
          );
        })}
        {slot ? (
          <div
            className={`hb-slot${slot.half ? " hb-slot--half" : ""}`}
            style={{ order: slot.order }}
            aria-hidden="true"
          />
        ) : null}
      </div>

      {editing ? null : (
        <button type="button" className="hb-edit" onClick={enterEdit}>
          <HomeMap rows={rows} />
          Edit Home
        </button>
      )}

      <p className="hb-said" aria-live="polite">
        {said}
      </p>

      {editing && !tour
        ? createPortal(
            <div
              className={`hb-dock${drag ? " is-carrying" : ""}`}
              role="toolbar"
              aria-label="Edit Home"
              data-no-tab-swipe=""
              data-no-arena-pull=""
            >
              <button type="button" onClick={undoLast} disabled={!undo.length}>
                Undo
              </button>
              <button type="button" onClick={reset}>
                Reset
              </button>
              <div ref={zoneRef} className={`hb-zone${dropState === "hide" ? " is-over" : ""}`}>
                {dropState === "hide"
                  ? "Let go to hide"
                  : dropState === "locked"
                    ? "This one always stays"
                    : "Drop here to hide"}
              </div>
              <button
                type="button"
                className="hb-done"
                onClick={() => {
                  cancel();
                  leaveEdit();
                }}
              >
                Done
              </button>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
