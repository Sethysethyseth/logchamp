import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { GlyphIcon } from "../GlyphIcon.jsx";
import { useBoardDrag } from "./useBoardDrag.js";
import "../../styles/edit-board.css";

/* Hidden cards list under everything that shows, so the page being edited
   looks like the page. Their saved place is untouched: Show puts them back. */
const hiddenLast = (rows) => [...rows.filter((r) => r.on), ...rows.filter((r) => !r.on)];

const ARROWS = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };
const NONE = {};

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
  const landed = drag ? list.map((l) => l.map((id) => (id === "slot" ? drag.id : id))) : list;
  hiddenLast(toRows(landed, rows, drag?.id)).forEach(({ id }, order) => {
    if (id !== drag?.id) place.set(id, { order, half: halves.has(id) });
    else if (list.flat().includes("slot")) slot = { order, half: halves.has("slot") };
  });
  return { place, slot };
}

/**
 * A list of sections, arranged by hand on the page itself. One flat list of
 * keyed cells in a two-column grid, so a move never remounts a section (no
 * refetch). `renderSection(id)` may render nothing: the cell then takes no
 * space.
 *
 * @param {{
 *   edit: ReturnType<typeof import("./useLayoutEdit.js").useLayoutEdit>,
 *   rows: { id: string, on: boolean, join?: boolean }[],
 *   sections: { id: string, label: string }[],
 *   onRows: (rows: object[]) => void,
 *   renderSection: (id: string) => import("react").ReactNode,
 *   locked?: string[],
 *   noJoin?: string[],
 *   pairUp?: string[] | null,
 *   blankLines?: Record<string, string>,
 *   notes?: Record<string, string>,
 *   tall?: boolean,
 *   className?: string,
 * }} props
 * `noJoin`: cards that must keep a full line. `pairUp`: two neighbours that
 * sit side by side on desktop only. `tall`: big cards (charts) that never
 * pair, fold to a preview while editing, and whose hold opens editing
 * without lifting. `notes`: extra words on a hidden card's strip.
 */
export function EditBoard({
  edit,
  rows,
  sections,
  onRows,
  renderSection,
  locked = [],
  noJoin = [],
  pairUp = null,
  blankLines = NONE,
  notes = NONE,
  tall = false,
  className = "",
}) {
  const { editing } = edit;
  const NAME = Object.fromEntries(sections.map((s) => [s.id, s.label]));
  const full = tall ? sections.map((s) => s.id) : noJoin;
  const boardRef = useRef(null);
  const focusNext = useRef(null);
  const showNext = useRef(null);
  const mates = useRef(new Map());
  const [empty, setEmpty] = useState(() => new Set());
  const { lines, splits } = splitFull(toLines(rows), full);

  function save(next) {
    if (JSON.stringify(next) === JSON.stringify(rows)) return;
    edit.record(() => onRows(next));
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

  const { drag, flip, cancel } = useBoardDrag({
    boardRef,
    zoneRef: edit.zoneRef,
    api: {
      editing,
      lines,
      noJoin: full,
      locked,
      tall,
      carrying: edit.carrying,
      enterEdit(id) {
        if (tall) showNext.current = id;
        edit.enter();
      },
      leaveEdit: edit.leave,
      commit,
    },
  });

  const { register, setCarry } = edit;
  const cancelRef = useRef(cancel);
  useLayoutEffect(() => {
    cancelRef.current = cancel;
  });
  useEffect(() => register({ flip, cancel: () => cancelRef.current() }), [register, flip]);
  const carry = drag ? drag.to?.kind || "move" : null;
  useEffect(() => {
    if (!carry) return undefined;
    setCarry(carry);
    return () => setCarry(null);
  }, [carry, setCarry]);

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

  useLayoutEffect(() => {
    /* A card moved by keyboard is re-inserted in the page: give it focus back. */
    const want = focusNext.current;
    focusNext.current = null;
    if (want) boardRef.current.querySelector(want)?.focus();
    /* Tall cards just folded: keep the one that was held on screen. */
    const held = editing && showNext.current;
    if (held) {
      showNext.current = null;
      boardRef.current.querySelector(`[data-cell="${held}"]`)?.scrollIntoView({ block: "center" });
    }
  });

  function change(nextLines, moved) {
    edit.flipAll();
    commit(nextLines, moved);
  }

  function hideCard(id) {
    focusNext.current = `[data-add="${id}"]`;
    change(hide(lines, id, locked), id);
    edit.say(`${NAME[id]} hidden`);
  }

  function showCard(id) {
    focusNext.current = `[data-cell="${id}"]`;
    edit.flipAll();
    save(restore(rows, id, mates.current.get(id)));
    edit.markBack(id);
    edit.say(`${NAME[id]} is back`);
  }

  function onKeyDown(e, id) {
    if (!editing || drag || e.target !== e.currentTarget) return;
    if ((e.key === "Delete" || e.key === "Backspace") && !locked.includes(id)) {
      e.preventDefault();
      hideCard(id);
      return;
    }
    const dir = ARROWS[e.key];
    if (!dir) return;
    e.preventDefault();
    const sideways = e.key === "ArrowLeft" || e.key === "ArrowRight";
    const next = sideways ? moveSideways(lines, id, dir, full) : moveVertical(lines, id, dir);
    if (JSON.stringify(next) === JSON.stringify(lines)) {
      edit.say(`${NAME[id]} cannot move that way`);
      return;
    }
    focusNext.current = `[data-cell="${id}"]`;
    change(next, id);
    const i = next.findIndex((line) => line.includes(id));
    const other = next[i].find((x) => x !== id);
    edit.say(
      other
        ? `${NAME[id]} ${next[i][0] === id ? "left" : "right"} of ${NAME[other]}, line ${i + 1}`
        : `${NAME[id]} on line ${i + 1} of ${next.length}`
    );
  }

  const blank = editing ? new Set() : empty;
  const { place, slot } = arrange(lines, rows, drag, blank);
  /* While editing, a hidden card becomes a strip under the others. It is the
     same cell, so it springs there; its section is not mounted. */
  const cells = editing
    ? hiddenLast(toRows(lines, rows)).map((r) => ({ id: r.id, ghost: !r.on }))
    : lines.flat().map((id) => ({ id, ghost: false }));
  const pairAt = pairUp && !drag ? cells.findIndex((c) => c.id === pairUp[0]) : -1;
  const sideBySide =
    pairAt >= 0 &&
    cells[pairAt + 1]?.id === pairUp[1] &&
    !cells[pairAt + 1].ghost &&
    lines.some((l) => l.length === 1 && l[0] === pairUp[0]) &&
    lines.some((l) => l.length === 1 && l[0] === pairUp[1]);
  const back = edit.back;

  return (
    <div
      className={`hb${tall ? " hb--tall" : ""}`}
      data-edit={editing ? "" : undefined}
      data-no-tab-swipe={editing ? "" : undefined}
      data-no-arena-pull={editing ? "" : undefined}
    >
      <div ref={boardRef} className={`hb-board ${className}`.trim()}>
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
                  <span className="hb-ghost__state">{notes[id] ? `Hidden ${notes[id]}` : "Hidden"}</span>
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
            sideBySide && pairUp.includes(id) ? "hb-cell--lg" : "",
            carried ? "hb-cell--carried" : "",
            carried && (drag.to?.kind === "hide" || drag.to?.kind === "locked") ? "hb-cell--over" : "",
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
                  <span>{blankLines[id] || "Nothing to show yet"}</span>
                </div>
              ) : null}
              {editing && !drag && !locked.includes(id) ? (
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
    </div>
  );
}
