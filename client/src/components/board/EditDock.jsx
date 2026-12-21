import { createPortal } from "react-dom";
import { useArenaTour } from "../../lib/arenaTour.js";
import { LayoutMap } from "./LayoutMap.jsx";

/** The quiet way in, after the last card. */
export function EditButton({ rows, accent, onClick, children }) {
  return (
    <button type="button" className="hb-edit" onClick={onClick}>
      <LayoutMap rows={rows} accent={accent} />
      {children}
    </button>
  );
}

/** Undo, Reset, the hide zone and Done, for one editing session. */
export function EditDock({ edit, label, onReset }) {
  const tour = useArenaTour();
  const { editing, said, carry, canUndo, zoneRef, undoLast, leave } = edit;
  if (!editing) return null;
  return (
    <>
      <p className="hb-said" aria-live="polite">
        {said}
      </p>
      {tour
        ? null
        : createPortal(
            <div
              className={`hb-dock${carry ? " is-carrying" : ""}`}
              role="toolbar"
              aria-label={label}
              data-no-tab-swipe=""
              data-no-arena-pull=""
            >
              <button type="button" onClick={undoLast} disabled={!canUndo}>
                Undo
              </button>
              <button type="button" onClick={onReset}>
                Reset
              </button>
              <div ref={zoneRef} className={`hb-zone${carry === "hide" ? " is-over" : ""}`}>
                {carry === "hide"
                  ? "Let go to hide"
                  : carry === "locked"
                    ? "This one always stays"
                    : "Drop here to hide"}
              </div>
              <button type="button" className="hb-done" onClick={leave}>
                Done
              </button>
            </div>,
            document.body
          )}
    </>
  );
}
