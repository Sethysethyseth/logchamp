import { useEffect, useState } from "react";
import { deleteOldChats, getOldChatCount } from "../../api/aiApi.js";
import { ConfirmPanel } from "../ConfirmPanel.jsx";
import { ErrorMessage } from "../ErrorMessage.jsx";

/** Chats left over from the coach, with one button to delete them. Hidden when there are none. */
export function OldCoachChats() {
  const [count, setCount] = useState(0);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getOldChatCount()
      .then((data) => {
        if (!cancelled) setCount(data?.count ?? 0);
      })
      .catch(() => {
        /* nothing to offer until it can be counted */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onDelete() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteOldChats();
      setCount(0);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
      setAsking(false);
    }
  }

  if (count === 0) return null;
  const chats = count === 1 ? "1 chat" : `${count} chats`;

  return (
    <section className="settings-section" aria-labelledby="settings-old-chats-heading">
      <h2 id="settings-old-chats-heading" className="settings-section-heading">
        Old coach chats
      </h2>
      <ErrorMessage error={error} />
      <div className="settings-group settings-security-form">
        <p className="muted small" style={{ margin: 0 }}>
          The coach has left the app. {chats} you had with it {count === 1 ? "is" : "are"} still stored.
        </p>
        <div className="settings-security-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setAsking(true)}>
            Delete old chats
          </button>
        </div>
      </div>
      <ConfirmPanel
        open={asking}
        tone="danger"
        title="Delete your old coach chats?"
        body={`${chats} will be deleted for good. Your workouts are not touched.`}
        confirmLabel="Delete chats"
        cancelLabel="Keep chats"
        busy={busy}
        onConfirm={() => void onDelete()}
        onCancel={() => {
          if (!busy) setAsking(false);
        }}
      />
    </section>
  );
}
