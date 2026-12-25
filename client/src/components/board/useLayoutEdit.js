import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readLayout, writeLayout } from "../../lib/layoutPref.js";

/**
 * One editing session on a page: on/off, undo, what the dock says. A page
 * can hold several EditBoards (Analytics: the top, and the open view); they
 * share this and one EditDock. Arriving with `{ state: { editLayout: true } }`
 * starts it, `false` ends it.
 */
export function useLayoutEdit() {
  const location = useLocation();
  const navigate = useNavigate();
  const asked = location.state?.editLayout;
  const [editing, setEditing] = useState(asked === true);
  const [undo, setUndo] = useState([]);
  const [said, setSaid] = useState("");
  const [back, setBack] = useState(null);
  const [carry, setCarryState] = useState(null);
  const carrying = useRef(false);
  const zoneRef = useRef(null);
  const boards = useRef(new Set());

  useEffect(() => {
    if (asked === undefined) return;
    if (!asked) boards.current.forEach((b) => b.cancel());
    // Also when the page was already open.
    setEditing(asked); // eslint-disable-line react-hooks/set-state-in-effect -- the route asks
    navigate(location.pathname + location.search, { replace: true, state: {} });
  }, [asked, location.pathname, location.search, navigate]);

  const setCarry = useCallback((kind) => {
    carrying.current = kind != null;
    setCarryState(kind);
  }, []);
  /** Boards register `{ flip, cancel }`; a change anywhere can shift all of them. */
  const register = useCallback((board) => {
    boards.current.add(board);
    return () => boards.current.delete(board);
  }, []);
  const flipAll = () => boards.current.forEach((b) => b.flip());

  return {
    editing,
    said,
    back,
    carry,
    carrying,
    zoneRef,
    canUndo: undo.length > 0,
    register,
    setCarry,
    say: setSaid,
    markBack: setBack,
    flipAll,
    enter() {
      if (editing) return;
      setUndo([]);
      setEditing(true);
    },
    leave() {
      if (!editing) return;
      boards.current.forEach((b) => b.cancel());
      flipAll();
      setEditing(false);
      setUndo([]);
      setSaid("");
      setBack(null);
    },
    /** Run a layout write that Undo can take back. */
    record(write) {
      const was = readLayout();
      setUndo((stack) => [...stack, was]);
      setBack(null);
      write();
    },
    undoLast() {
      const prev = undo[undo.length - 1];
      if (!prev) return;
      flipAll();
      setUndo(undo.slice(0, -1));
      writeLayout(prev);
      setBack(null);
      setSaid("Undone");
    },
  };
}
