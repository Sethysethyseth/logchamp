import { useEffect, useState } from "react";
import { getSetChanges, undoSetChange } from "../../api/aiApi.js";
import { setChangeLine } from "../../lib/setChangeText.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { ErrorMessage } from "../ErrorMessage.jsx";

const SHOWN_SETS = 4;

const day = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Every fix an assistant made to logged sets, each with Undo. Stays up after
 * the permission is turned off; hidden while there is nothing to show.
 */
export function AssistantSetChanges() {
  const [changes, setChanges] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getSetChanges()
      .then((data) => {
        if (!cancelled) setChanges(data.changes ?? []);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onUndo(id) {
    if (busyId != null) return;
    setBusyId(id);
    setError(null);
    try {
      const undone = await undoSetChange(id);
      setChanges((list) => list.map((c) => (c.changeId === id ? undone : c)));
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  if (changes.length === 0 && !error) return null;
  const unit = loadWeightUnit();

  return (
    <section className="settings-section" aria-labelledby="settings-ai-changes-heading">
      <h2 id="settings-ai-changes-heading" className="settings-section-heading">
        Fixes by assistants
      </h2>
      <ErrorMessage error={error} />
      {changes.length > 0 ? (
        <div className="settings-group">
          {changes.map((change) => {
            const undone = change.status === "undone";
            const more = change.sets.length - SHOWN_SETS;
            return (
              <div key={change.changeId} className={`ai-change${undone ? " ai-change--undone" : ""}`}>
                <div className="ai-change__text">
                  {change.sets.slice(0, SHOWN_SETS).map((set) => (
                    <p key={set.setId} className="ai-change__set">
                      {setChangeLine(set, unit)}
                    </p>
                  ))}
                  {more > 0 ? <p className="muted small">and {more} more</p> : null}
                  <p className="muted small">
                    Workout on {day(change.sets[0].date)} · {undone ? "Undone" : "Fixed"}{" "}
                    {day(undone ? change.undoneAt : change.appliedAt)}
                  </p>
                </div>
                {undone ? null : (
                  <button
                    type="button"
                    className="btn btn-secondary btn--compact"
                    disabled={busyId != null}
                    onClick={() => void onUndo(change.changeId)}
                  >
                    {busyId === change.changeId ? "Undoing…" : "Undo"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
