import { useCallback, useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { lockCard } from "../../lib/lockScreenCard.js";
import { AppView } from "./AppView.jsx";
import { Controls } from "./Controls.jsx";
import { cardCtx, reducer, simNow, startState } from "./demoState.js";
import { useMedia, useSimNow, useWindowHeight } from "./hooks.js";
import { Phone } from "./Phone.jsx";

const SEND_MS = 400;
const FRAMED_HEIGHT = 872;

export function Demo() {
  const [state, act] = useReducer(reducer, null, () => startState(Date.now()));
  const dispatch = useCallback((action) => act({ ...action, at: Date.now() }), []);
  const onTap = useCallback((id) => dispatch(id === "body" ? { type: "openApp" } : { type: "tap", id }), [dispatch]);
  const wide = useMedia("(min-width: 1000px)");
  const windowHeight = useWindowHeight();
  const sheet = useRef(null);

  const { palette, mode, queue, signal, tokenOk, restRun, clock, screen } = state;

  useLayoutEffect(() => {
    document.documentElement.dataset.palette = palette;
    document.documentElement.dataset.theme = mode;
  }, [palette, mode]);

  // The pretend server: one save at a time, in order. Retries when something changes.
  const nextJob = queue[0]?.id;
  useEffect(() => {
    if (nextJob == null) return undefined;
    const timer = setTimeout(() => dispatch({ type: "send" }), SEND_MS);
    return () => clearTimeout(timer);
  }, [nextJob, signal, tokenOk, dispatch]);

  // Like the phone's own alarm: set once for the end of the rest, screen on or off.
  useEffect(() => {
    if (!restRun) return undefined;
    const left = restRun.startedAtMs + restRun.durationMs - simNow(clock, Date.now());
    if (left <= 0) return undefined;
    const timer = setTimeout(() => dispatch({ type: "buzz" }), left / clock.rate);
    return () => clearTimeout(timer);
  }, [restRun, clock, dispatch]);

  if (wide) {
    return (
      <main className="ls-desk">
        <aside className="ls-desk__side">
          <h1>Lock screen demo</h1>
          <p className="ls-note-line" role="status">
            {state.note}
          </p>
          <Controls state={state} dispatch={dispatch} />
        </aside>
        <div className="ls-desk__phone">
          <Phone state={state} dispatch={dispatch} onTap={onTap} framed scale={Math.min(1, (windowHeight - 32) / FRAMED_HEIGHT)} />
        </div>
        <div className="ls-desk__app">
          <p className="ls-kicker">The same workout in the app</p>
          <AppView state={state} dispatch={dispatch} />
          <NextSave state={state} />
        </div>
      </main>
    );
  }

  const show = (next) => dispatch({ type: "set", values: { screen: next, peek: false, buzzedOff: false } });
  return (
    <main className="ls-hand">
      <Phone state={state} dispatch={dispatch} onTap={onTap} />
      <div className="ls-dock" data-screen={screen}>
        <button type="button" onClick={() => show(screen === "off" || screen === "app" ? "lock" : "off")}>
          {screen === "off" ? "Wake" : screen === "app" ? "Lock phone" : "Screen off"}
        </button>
        <button type="button" onClick={() => sheet.current?.showModal()}>
          Demo
        </button>
      </div>
      <dialog
        ref={sheet}
        className="ls-sheet"
        aria-label="Demo controls"
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <div className="ls-sheet__in">
          <div className="ls-sheet__head">
            <p className="ls-note-line">{state.note}</p>
            <button type="button" onClick={() => sheet.current?.close()}>
              Done
            </button>
          </div>
          <Controls state={state} dispatch={dispatch} />
        </div>
      </dialog>
    </main>
  );
}

/** The exact request behind the Log button, for checking against the app's. */
function NextSave({ state }) {
  const now = useSimNow(state.clock);
  const card = lockCard(cardCtx(state, now));
  return (
    <details className="ls-json">
      <summary>What Log set will send</summary>
      <pre>{card.request ? JSON.stringify(card.request, null, 2) : "Nothing to log from the card right now."}</pre>
    </details>
  );
}
