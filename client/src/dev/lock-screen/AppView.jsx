import { useEffect, useId, useRef, useState } from "react";
import { parseSeconds } from "../../components/blocks/log/parseSeconds.js";
import { formatRest, remainingMs } from "../../lib/restTimer.js";
import { sessionDisplayTitle } from "../../lib/sessionDisplay.js";
import {
  elapsedLabel,
  loadLabel,
  lockCard,
  lockCardSlots,
  setCountsAsLogged,
} from "../../lib/lockScreenCard.js";
import { cardCtx } from "./demoState.js";
import { useSimNow } from "./hooks.js";

/** A plain stand-in for the workout page. It shares the card's state and its save path. */
export function AppView({ state, dispatch, inPhone = false }) {
  const now = useSimNow(state.clock);
  const ctx = cardCtx(state, now);
  const card = lockCard(ctx);
  const { session, prefs, queue, signal } = state;
  const root = useRef(null);

  // Opened from the card: land on the set it was showing, on Finish, or on Sign in.
  const { signedOut } = state;
  useEffect(() => {
    if (!inPhone || signedOut) return;
    const here = root.current?.querySelector("[data-here]");
    (here ?? root.current?.querySelector(".ls-app__end"))?.scrollIntoView({ block: "center" });
    here?.querySelector('input[data-empty=""]')?.focus({ preventScroll: true });
  }, [inPhone, signedOut]);

  if (!session) {
    return (
      <section ref={root} className="ls-app">
        <h2>No workout</h2>
        <button type="button" className="btn" onClick={() => dispatch({ type: "start", kind: state.kind })}>
          Start again
        </button>
      </section>
    );
  }

  const done = Boolean(session.completedAt);
  const slots = lockCardSlots(ctx);
  const logged = slots.filter((s) => s.logged).length;
  const hereKey = done ? null : card.slot?.key ?? null;
  const waiting = new Set(state.stalled ? queue.map((job) => job.setId) : []);
  const restLeft = state.restRun ? remainingMs(state.restRun.startedAtMs, state.restRun.durationMs, now) : 0;
  const blocked = queue.length > 0 || !signal;
  const exercises = [...new Set(slots.map((s) => s.seId))].map((id) => slots.filter((s) => s.seId === id));

  return (
    <section ref={root} className="ls-app" aria-label="In the app">
      <header className="ls-app__head">
        <h2>{sessionDisplayTitle(session)}</h2>
        <p>
          {logged} {logged === 1 ? "set" : "sets"} logged ·{" "}
          {elapsedLabel(Date.parse(session.startedAt), done ? Date.parse(session.completedAt) : now)}
          {restLeft > 0 ? <strong> · Rest {formatRest(restLeft)}</strong> : null}
        </p>
      </header>

      {state.signedOut ? (
        <Banner text="You are signed out. Your sets are kept." action="Sign in" onClick={() => dispatch({ type: "token", on: true })} />
      ) : waiting.size > 0 ? (
        <Banner text={`${card.waiting || "Changes waiting to sync"}.`} />
      ) : null}
      {!done && !card.visible ? (
        <Banner text="Not on your lock screen." action="Show on lock screen" onClick={() => dispatch({ type: "restore" })} />
      ) : null}

      {exercises.map((rows) => (
        <div key={rows[0].seId} className="ls-ex">
          <h3>{rows[0].name}</h3>
          <ul>
            {rows.map((slot) => (
              <SetRow
                key={slot.key}
                slot={slot}
                session={session}
                unit={prefs.weightUnit}
                here={slot.key === hereKey}
                waiting={waiting.has(slot.set?.id)}
                done={done}
                dispatch={dispatch}
              />
            ))}
          </ul>
        </div>
      ))}

      {done ? (
        <button type="button" className="btn" onClick={() => dispatch({ type: "start", kind: state.kind })}>
          Start again
        </button>
      ) : (
        <div className="ls-app__end">
          <button type="button" className="btn" disabled={logged === 0 || blocked} onClick={() => dispatch({ type: "finish" })}>
            {blocked ? "Finish after sync" : "Finish workout"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => dispatch({ type: "discard" })}>
            Discard
          </button>
        </div>
      )}
    </section>
  );
}

function Banner({ text, action, onClick }) {
  return (
    <div className="ls-banner">
      <span>{text}</span>
      {action ? (
        <button type="button" onClick={onClick}>
          {action}
        </button>
      ) : null}
    </div>
  );
}

function SetRow({ slot, session, unit, here, waiting, done, dispatch }) {
  const id = useId();
  const row = useRef(null);
  const [edits, setEdits] = useState({});
  const { draft, timed } = slot.load;
  const side = slot.side === "L" ? " left" : slot.side === "R" ? " right" : "";
  const name = `Set ${slot.index + 1}${side}`;
  const mark = `${slot.index + 1}${slot.side ?? ""}`;

  if (slot.logged || !slot.open || done) {
    return (
      <li className="ls-set" data-logged={slot.logged ? "" : undefined} data-here={here ? "" : undefined}>
        <button
          type="button"
          className="ls-set__num"
          disabled={!slot.logged || done}
          aria-label={slot.logged ? `Undo ${name}` : name}
          onClick={() => dispatch({ type: "appUndo", key: slot.key })}
        >
          {slot.logged ? "✓" : mark}
        </button>
        <span className="ls-set__load">
          {slot.side && slot.logged ? `${slot.side} · ` : ""}
          {loadLabel(slot.logged ? slot.set : draft, unit) || "-"}
        </span>
        {waiting ? <span className="ls-set__wait">Waiting</span> : null}
      </li>
    );
  }

  const fields = timed ? ["weight", "durationSec"] : ["weight", "reps"];
  const words = { weight: unit, reps: "reps", durationSec: "sec" };
  const typed = Object.fromEntries(Object.entries(edits).filter(([, v]) => v !== ""));
  const log = () => {
    const full = { ...draft, ...typed };
    const ready = setCountsAsLogged({ ...full, durationSec: parseSeconds(full.durationSec) }, session);
    const bad = fields.some((f) => typed[f] != null && !(Number(typed[f]) >= 0));
    if (!ready || bad) {
      row.current?.querySelector('input[data-empty=""]')?.focus();
      return;
    }
    setEdits({});
    dispatch({ type: "appLog", key: slot.key, edits: typed });
  };
  return (
    <li className="ls-set" data-open="" data-here={here ? "" : undefined}>
      <form
        ref={row}
        onSubmit={(e) => {
          e.preventDefault();
          log();
        }}
      >
        <button type="submit" className="ls-set__num" aria-label={`Log ${name}`}>
          {mark}
        </button>
        {fields.map((field) => (
          <span key={field} className="ls-field">
            <input
              id={`${id}-${field}`}
              inputMode="decimal"
              autoComplete="off"
              aria-label={`${name}, ${words[field]}`}
              data-empty={!edits[field] && !draft[field] ? "" : undefined}
              placeholder={draft[field]}
              value={edits[field] ?? ""}
              onChange={(e) => setEdits({ ...edits, [field]: e.target.value })}
            />
            <span aria-hidden="true">{words[field]}</span>
          </span>
        ))}
      </form>
    </li>
  );
}
