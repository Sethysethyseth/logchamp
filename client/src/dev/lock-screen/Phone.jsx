import { useEffect, useRef } from "react";
import { PixelCrown } from "../../components/motion/PixelCrown.jsx";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { lockCard } from "../../lib/lockScreenCard.js";
import { AppView } from "./AppView.jsx";
import { cardCtx } from "./demoState.js";
import { useSimNow } from "./hooks.js";
import { AndroidCard, IphoneCard, Swipeable } from "./LockCard.jsx";

/* A drawing of a phone. Everything outside the card is a stand-in. */

const time = (at) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/ .*/, "");
const date = (at, style) => new Date(at).toLocaleDateString("en-US", { weekday: style, month: style, day: "numeric" });

function StatusIcons({ signal }) {
  return (
    <span className="ls-status__icons" aria-hidden="true">
      {signal ? (
        <svg viewBox="0 0 18 12">
          <path d="M0 8h3v4H0zM5 5.500h3V12H5zM10 3h3v9h-3zM15 0h3v12h-3z" />
        </svg>
      ) : (
        <span>No signal</span>
      )}
      <svg viewBox="0 0 26 12">
        <path d="M2 0h19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2Zm0 1.500v9h19v-9ZM24.200 4h1.800v4h-1.800z" />
        <path d="M3 2.500h14v7H3z" />
      </svg>
    </span>
  );
}

function Island({ card, onTap, onHold, clock, expanded }) {
  const hold = useRef(0);
  const held = useRef(false);
  if (!card) return <div className="ls-island" aria-hidden="true" />;
  if (expanded) {
    return (
      <div className="ls-island ls-island--big">
        <IphoneCard card={card} clock={clock} onTap={onTap} island />
      </div>
    );
  }
  const stop = () => clearTimeout(hold.current);
  return (
    <button
      type="button"
      className="ls-island ls-island--on"
      aria-label={`LogChamp, ${card.chip}. Hold to expand.`}
      onPointerDown={() => {
        held.current = false;
        hold.current = setTimeout(() => {
          held.current = true;
          onHold();
        }, 350);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => !held.current && onTap("body")}
    >
      <PixelCrown className="ls-crown" />
      <span>{card.chip}</span>
    </button>
  );
}

function LockScreen({ state, dispatch, onTap }) {
  const now = useSimNow(state.clock);
  const card = lockCard(cardCtx(state, now));
  const iphone = state.phone === "iphone";
  const workout = card.visible ? (
    <Swipeable key="card" resetKey={state.session?.startedAt} onDismiss={() => dispatch({ type: "dismiss" })}>
      {iphone ? (
        <IphoneCard card={card} clock={state.clock} onTap={onTap} />
      ) : (
        <AndroidCard card={card} clock={state.clock} onTap={onTap} look={state.androidLook} />
      )}
    </Swipeable>
  ) : null;
  const message = (
    <div key="message" className="ls-note ls-note--other">
      <div className="ls-note__top">
        <span className="ls-note__icon" />
        <span className="ls-cut">Messages</span>
        <span className="ls-note__time">2 min</span>
      </div>
      <div className="ls-cut">2 new messages</div>
    </div>
  );
  if (iphone) {
    return (
      <div className="ls-face ls-face--iphone">
        <div className="ls-status">
          <StatusIcons signal={state.signal} />
        </div>
        <Island />
        <div className="ls-when">
          <span>{date(now, "long")}</span>
          <strong>{time(now)}</strong>
        </div>
        <div className="ls-stack">{workout}</div>
        <div className="ls-corners" aria-hidden="true">
          <span>
            <svg viewBox="0 0 24 24">
              <path d="M8 2h8v3l-2 3.500V21a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V8.500L8 5Z" />
            </svg>
          </span>
          <span>
            <svg viewBox="0 0 24 24">
              <path d="M9 4h6l1.500 2.500H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.500a2 2 0 0 1 2-2h3.500Zm3 4.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9Z" />
            </svg>
          </span>
        </div>
      </div>
    );
  }
  // Google puts a Live Update on top. An ordinary colored one can sink.
  const stack = state.androidLook === "pinned" ? [workout, message] : [message, workout];
  return (
    <div className="ls-face ls-face--android">
      <div className="ls-status">
        <Chip card={card} state={state} />
        <StatusIcons signal={state.signal} />
      </div>
      <div className="ls-when">
        <strong>{time(now)}</strong>
        <span>{date(now, "short")}</span>
      </div>
      <div className="ls-stack">{stack}</div>
    </div>
  );
}

function Chip({ card, state, onClick }) {
  if (!card.visible || state.androidLook !== "pinned") return <span />;
  const body = (
    <>
      <PixelCrown className="ls-crown" />
      {card.chip}
    </>
  );
  return onClick ? (
    <button type="button" className="ls-chip" onClick={onClick} aria-label={`LogChamp, ${card.chip}`}>
      {body}
    </button>
  ) : (
    <span className="ls-chip">{body}</span>
  );
}

function HomeScreen({ state, dispatch, onTap }) {
  const now = useSimNow(state.clock);
  const card = lockCard(cardCtx(state, now));
  const iphone = state.phone === "iphone";
  const { peek } = state;
  const setPeek = (on) => dispatch({ type: "set", values: { peek: on } });
  return (
    <div className={`ls-face ls-face--${state.phone} ls-face--home`}>
      <div className="ls-status">
        <span className="ls-status__left">
          {time(now)}
          {iphone ? null : <Chip card={card} state={state} onClick={() => setPeek(!peek)} />}
        </span>
        <StatusIcons signal={state.signal} />
      </div>
      {iphone ? (
        <Island
          card={card.visible ? card : null}
          clock={state.clock}
          onTap={onTap}
          expanded={peek}
          onHold={() => setPeek(true)}
        />
      ) : peek && card.visible && state.androidLook === "pinned" ? (
        <div className="ls-headsup">
          <AndroidCard card={card} clock={state.clock} onTap={onTap} look="pinned" />
        </div>
      ) : null}
      <button type="button" className="ls-apps" aria-label="Home screen" tabIndex={-1} onClick={() => setPeek(false)}>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} />
        ))}
      </button>
      <p className="ls-hint">
        {!card.visible
          ? "No card right now."
          : iphone
            ? "Hold the island for the full card. Tap it to open the app."
            : state.androidLook === "pinned"
              ? "Tap the chip at the top for the full card."
              : "Full color has no chip up here."}
      </p>
      <button type="button" className="ls-appicon" onClick={() => onTap("body")}>
        <span>
          <PixelCrown />
        </span>
        LogChamp
      </button>
    </div>
  );
}

export function Phone({ state, dispatch, onTap, framed, scale = 1 }) {
  const { screen, buzzes } = state;
  const body = useRef(null);

  useEffect(() => {
    if (buzzes === 0) return;
    try {
      navigator.vibrate?.(200);
    } catch {
      /* no buzzer here */
    }
    if (prefersReducedMotion()) return;
    const shake = [0, -4, 4, -3, 3, -1, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    body.current?.animate(shake, { duration: 320 });
  }, [buzzes]);

  const show = (next) => dispatch({ type: "set", values: { screen: next, peek: false, buzzedOff: false } });
  const view = (
    <div ref={body} className="ls-phone" data-phone={state.phone} data-screen={screen} data-framed={framed ? "" : undefined}>
      <div className="ls-screen">
        {screen === "off" ? (
          <button type="button" className="ls-off" onClick={() => show("lock")}>
            {state.buzzedOff ? "Buzz. Rest is over. Tap to wake" : "Tap to wake"}
          </button>
        ) : null}
        {screen === "lock" ? <LockScreen state={state} dispatch={dispatch} onTap={onTap} /> : null}
        {screen === "home" ? <HomeScreen state={state} dispatch={dispatch} onTap={onTap} /> : null}
        {screen === "app" ? <AppView state={state} dispatch={dispatch} inPhone /> : null}
        {framed && (screen === "lock" || screen === "app") ? (
          <button
            type="button"
            className="ls-homebar"
            aria-label={screen === "lock" ? "Unlock" : "Leave the app"}
            onClick={() => show("home")}
          />
        ) : null}
      </div>
      {framed ? (
        <button
          type="button"
          className="ls-power"
          aria-label={screen === "off" ? "Wake phone" : "Lock phone"}
          title={screen === "off" ? "Wake phone" : "Lock phone"}
          onClick={() => show(screen === "off" ? "lock" : "off")}
        />
      ) : null}
    </div>
  );
  if (!framed) return view;
  return (
    <div className="ls-fit" style={{ "--ls-scale": scale }}>
      {view}
    </div>
  );
}
