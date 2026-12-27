import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { sceneSignal } from "../../lib/sceneSignal.js";
import { useCrownThrow } from "./useCrownThrow.js";
import "./crown-play.css";

const RAIN_TAPS = 5;
const RAIN_WINDOW_MS = 2000;
const RAIN_MS = 3200;
const TAP_PX = 6; // further than this and it is in your hand, not tapped
const nothing = () => {};

function makeDrops() {
  return Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.round(Math.random() * 96),
    size: 12 + Math.round(Math.random() * 3) * 6,
    fall: 1200 + Math.round(Math.random() * 1100),
    delay: Math.round(Math.random() * 900),
  }));
}

/**
 * The Home masthead crown, as a quiet easter egg (MX). A tap flips it like
 * an 8-bit coin; five quick taps make it rain crowns - over the page, or
 * under Arena view inside the arena, landing on its floor. Drag it and it is
 * the loader's crown: pick it up, throw it (useCrownThrow). Pure decoration:
 * it stays out of the tab order and the accessibility tree, like the plain
 * crown it replaces. Reduced motion: the CSS does nothing, taps are inert.
 */
export function CrownEgg() {
  const [flip, setFlip] = useState(0);
  const [rain, setRain] = useState(null);
  const taps = useRef([]);
  const coin = useRef(null); // what flips; the crown in it stays mounted, or the throw loses it
  const eggRef = useCrownThrow(true, {
    threshold: TAP_PX,
    onPlay: nothing,
    canGrab: () => {
      coin.current.getAnimations().forEach((a) => a.finish()); // picked up mid-flip it would hang squashed, away from the finger
      return true;
    },
  });

  /* The first flip starts with its class; the next ones start it over. */
  useEffect(() => {
    if (flip < 2) return;
    for (const a of coin.current.getAnimations()) {
      a.currentTime = 0;
      a.play();
    }
  }, [flip]);

  useEffect(() => {
    if (!rain) return undefined;
    const timer = setTimeout(() => setRain(null), RAIN_MS);
    return () => clearTimeout(timer);
  }, [rain]);

  function onTap() {
    setFlip((n) => n + 1);
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < RAIN_WINDOW_MS), now];
    if (taps.current.length >= RAIN_TAPS) {
      taps.current = [];
      if (document.documentElement.hasAttribute("data-arena")) sceneSignal("rain");
      else setRain({ id: now, drops: makeDrops() });
      try {
        navigator.vibrate?.(24);
      } catch {
        /* no haptics here - fine */
      }
    }
  }

  return (
    <>
      <button
        ref={eggRef}
        type="button"
        className="crown-egg"
        tabIndex={-1}
        aria-hidden="true"
        data-throw=""
        onClick={onTap}
      >
        <span ref={coin} className={`crown-egg__coin${flip ? " crown-egg__flip" : ""}`}>
          <span className="home-masthead__crown" data-crown="" />
        </span>
        {flip ? (
          <span className="crown-sparks" key={`s${flip}`}>
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </button>
      {rain
        ? createPortal(
            <div className="crown-rain" key={rain.id} aria-hidden="true">
              {rain.drops.map((d) => (
                <span
                  key={d.id}
                  className="home-masthead__crown crown-rain__drop"
                  style={{
                    left: `${d.x}%`,
                    width: d.size,
                    height: d.size,
                    animationDuration: `${d.fall}ms`,
                    animationDelay: `${d.delay}ms`,
                  }}
                />
              ))}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
