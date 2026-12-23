import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PixelCrown } from "../../components/motion/PixelCrown.jsx";
import { useSwipeDismiss } from "../../components/motion/useSwipeDismiss.js";
import { LOCK_CARD_TIMES } from "../../lib/lockScreenCard.js";
import { remainingMs } from "../../lib/restTimer.js";
import { useReducedMotion } from "../../lib/useReducedMotion.js";
import { simNow } from "./demoState.js";

/** Drains smoothly from the rest's own timestamps; a +15s glides to its new spot. */
function RestBar({ rest, clock }) {
  const fill = useRef(null);
  const shown = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      let left = remainingMs(rest.startedAtMs, rest.durationMs, simNow(clock, Date.now()));
      if (reduced) left = Math.ceil(left / 1000) * 1000;
      const target = rest.durationMs > 0 ? Math.min(1, left / rest.durationMs) : 0;
      const from = shown.current ?? target;
      shown.current = reduced ? target : from + (target - from) * 0.2;
      if (fill.current) fill.current.style.transform = `scaleX(${shown.current})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [rest.startedAtMs, rest.durationMs, clock, reduced]);
  return (
    <div className="ls-bar" aria-hidden="true">
      <span className="ls-bar__cell">
        <span ref={fill} className="ls-bar__rest" />
      </span>
    </div>
  );
}

function CardBar({ card, clock }) {
  if (card.rest) return <RestBar rest={card.rest} clock={clock} />;
  return (
    <div className="ls-bar" aria-hidden="true">
      {card.segments.map((state, i) => (
        <span key={i} className="ls-bar__cell" data-state={state} />
      ))}
    </div>
  );
}

/**
 * The buttons hold their places between states. A button that just started to
 * mean something else ignores taps for a moment if the last tap was on it, or
 * if it changed by itself (rest ran out). So a double tap on Log set cannot
 * reach whatever took its place, while Next then Log set stays instant.
 */
function CardButtons({ card, onTap }) {
  const { buttons } = card;
  const seen = useRef([]);
  const pressed = useRef({ i: -1, at: -Infinity });
  const [logged, setLogged] = useState(false);

  useLayoutEffect(() => {
    const at = performance.now();
    const before = seen.current;
    const byOther = at - pressed.current.at < LOCK_CARD_TIMES.settleMs;
    seen.current = buttons.map((b, i) => {
      if (before.length !== buttons.length) return { key: b.key, at: before.length === 0 ? -Infinity : at };
      if (before[i].key === b.key) return before[i];
      return { key: b.key, at: byOther && pressed.current.i !== i ? -Infinity : at };
    });
  }, [buttons]);

  useEffect(() => {
    if (!logged) return undefined;
    const timer = setTimeout(() => setLogged(false), LOCK_CARD_TIMES.settleMs);
    return () => clearTimeout(timer);
  }, [logged]);

  // An event's timeStamp runs on the same clock as performance.now().
  const press = (b, i, at) => {
    if (b.disabled || at - seen.current[i].at < LOCK_CARD_TIMES.settleMs) return;
    pressed.current = { i, at };
    if (b.id === "log") setLogged(true);
    onTap(b.id);
  };

  return (
    <div className="ls-acts" data-count={buttons.length} data-state={card.state}>
      {buttons.map((b, i) => {
        const check = logged && i === 1;
        return (
          <button
            key={i}
            type="button"
            className="ls-act"
            data-act={b.id}
            data-primary={b.primary || check ? "" : undefined}
            data-check={check ? "" : undefined}
            aria-label={b.say}
            aria-disabled={b.disabled || undefined}
            onClick={(e) => press(b, i, e.timeStamp)}
          >
            {check ? <CheckMark /> : null}
            {check ? "Logged" : b.label}
          </button>
        );
      })}
    </div>
  );
}

function CheckMark() {
  return (
    <svg className="ls-check" viewBox="0 0 12 10" aria-hidden="true">
      <path d="M1 5.2 4.4 8.6 11 1.4" />
    </svg>
  );
}

function OpenArea({ onTap }) {
  return <button type="button" className="ls-open" aria-label="Open LogChamp" onClick={() => onTap("body")} />;
}

function Name({ card }) {
  const { length } = card.title;
  const fit = length > 25 ? "wrap" : length > 18 ? "small" : undefined;
  return (
    <div key={card.title} className="ls-name" data-fit={fit} title={card.title}>
      {card.title}
    </div>
  );
}

export function IphoneCard({ card, clock, onTap, island = false }) {
  return (
    <div className={`ls-live${island ? " ls-live--island" : ""}`} data-state={card.state}>
      {island ? null : <div className="ls-live__art" aria-hidden="true" />}
      <OpenArea onTap={onTap} />
      <div className="ls-live__top" data-waiting={card.waiting ? "" : undefined}>
        <PixelCrown className="ls-crown" />
        <span className="ls-cut">{card.state === "restOver" && !card.waiting ? "Rest over" : card.waiting || card.top}</span>
        <span className="ls-live__time">{card.elapsed}</span>
      </div>
      <div className="ls-live__title">
        <Name card={card} />
        {card.clock ? <span className="ls-clock">{card.clock}</span> : null}
      </div>
      <div className="ls-live__line ls-cut">{card.line}</div>
      <CardBar card={card} clock={clock} />
      <CardButtons card={card} onTap={onTap} />
    </div>
  );
}

export function AndroidCard({ card, clock, onTap, look }) {
  const top = card.waiting || (card.state === "restOver" ? "Rest over" : card.top);
  return (
    <div className="ls-note ls-note--live" data-look={look} data-state={card.state}>
      <OpenArea onTap={onTap} />
      <div className="ls-note__top">
        <span className="ls-note__icon">
          <PixelCrown />
        </span>
        <span className="ls-cut">LogChamp · {top}</span>
        <span className="ls-note__time">{card.clock || card.elapsed}</span>
      </div>
      <div className="ls-note__body">
        <div>
          <Name card={card} />
          <div className="ls-cut">{card.line}</div>
        </div>
        <div className="ls-note__art" aria-hidden="true" />
      </div>
      <CardBar card={card} clock={clock} />
      <CardButtons card={card} onTap={onTap} />
    </div>
  );
}

/** A card on the lock screen can be thrown off to either side. */
export function Swipeable({ onDismiss, resetKey, children }) {
  const { ref, handlers } = useSwipeDismiss({ onDismiss, resetKey });
  return (
    <div ref={ref} className="ls-swipe" {...handlers}>
      {children}
    </div>
  );
}
