import { useEffect, useLayoutEffect, useState } from "react";
import { noteLoaderCrown, stampLoaderCrown } from "./motion/crownIntroStore.js";
import { useArenaView } from "../lib/arenaPref.js";
import { PixelCrown } from "./motion/PixelCrown.jsx";
import { useCrownThrow } from "./motion/useCrownThrow.js";
import "./motion/crown-play.css";

const SHOW_DELAY_MS = 400;
const SLOW_DELAY_MS = 4000;

// Cold-start UX per WORKOUTDB_MASTER_PROMPT_17.md ("Motion / loading"):
// fast/cached loads never flash a loader; only a load that's actually slow
// escalates to honest copy ("waking up the server...").
function useDelayedReveal(enabled, delayMs, slowMs) {
  const [visible, setVisible] = useState(!enabled);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const showTimer = setTimeout(() => setVisible(true), delayMs);
    const slowTimer = setTimeout(() => setSlow(true), delayMs + slowMs);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(slowTimer);
    };
  }, [enabled, delayMs, slowMs]);

  return { visible, slow };
}

/**
 * The one waiting motif: a barbell that loads plates from the inside out,
 * holds, and unloads. Pure CSS; `plates` sets how many pairs.
 */
export function Barbell({ plates = 3, inline = false, className = "" }) {
  const pairs = Math.max(1, Math.min(3, plates));
  const sides = [];
  for (let i = pairs; i >= 1; i -= 1) sides.push(`l${i}`);
  for (let i = 1; i <= pairs; i += 1) sides.push(`r${i}`);
  return (
    <span
      className={`barbell${inline ? " barbell--inline" : ""}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    >
      <span className="barbell__bar" />
      {sides.map((side) => (
        <span key={side} className={`barbell__plate barbell__plate--${side}`} />
      ))}
    </span>
  );
}

const SKELETON_VARIANTS = {
  /* History / Library / roster: a stack of row cards. */
  list: ({ rows }) => (
    <div className="skeleton skeleton--list">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton__row" />
      ))}
    </div>
  ),
  /* Analytics: KPI tiles, the view tabs, then a chart card
     with a stack of bar-shaped rows so the height lands where the real
     chart will. */
  analytics: () => (
    <div className="skeleton skeleton--analytics">
      <div className="skeleton__tiles">
        <div className="skeleton__tile" />
        <div className="skeleton__tile" />
        <div className="skeleton__tile" />
        <div className="skeleton__tile" />
      </div>
      <div className="skeleton__tabs" aria-hidden="true">
        <span className="skeleton__tab" />
        <span className="skeleton__tab" />
        <span className="skeleton__tab" />
        <span className="skeleton__tab" />
      </div>
      <div className="skeleton__block skeleton__block--chart">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className="skeleton__chart-row" style={{ "--w": `${88 - i * 6}%` }} />
        ))}
      </div>
    </div>
  ),
  /* History: a month label, then rows that carry the date-chip shape. */
  history: ({ rows }) => (
    <div className="skeleton skeleton--history">
      <div className="skeleton__label" />
      <div className="skeleton__group">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="skeleton__row skeleton__row--dated" />
        ))}
      </div>
    </div>
  ),
  /* A workout or template: a title line, then exercise blocks. */
  session: ({ rows }) => (
    <div className="skeleton skeleton--session">
      <div className="skeleton__title" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton__block skeleton__block--short" />
      ))}
    </div>
  ),
  /* Settings-style detail: a couple of grouped rows. */
  settings: () => (
    <div className="skeleton skeleton--settings">
      <div className="skeleton__block skeleton__block--short" />
      <div className="skeleton__row" />
    </div>
  ),
  /* Library: the action row, the type tabs, then row cards - the same
     silhouette the loaded tab has, so nothing pops in lower. */
  library: ({ rows }) => (
    <div className="skeleton skeleton--library">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton__row skeleton__row--card" />
      ))}
    </div>
  ),
  /* Block run page: the sticky header, the week pills, the day strip, then
     the day card - geometry copied from the loaded page. */
  blockrun: () => (
    <div className="skeleton skeleton--blockrun">
      <div className="skeleton__title skeleton__title--bar" />
      <div className="skeleton__pills" aria-hidden="true">
        <span className="skeleton__pill" />
        <span className="skeleton__pill" />
        <span className="skeleton__pill" />
        <span className="skeleton__pill" />
      </div>
      <div className="skeleton__pills skeleton__pills--days" aria-hidden="true">
        <span className="skeleton__pill skeleton__pill--day" />
        <span className="skeleton__pill skeleton__pill--day" />
        <span className="skeleton__pill skeleton__pill--day" />
      </div>
      <div className="skeleton__block skeleton__block--day" />
    </div>
  ),
  /* Completed session, before the row preview exists: back chip, title,
     a 3x2 stat grid, then two exercise cards. */
  sessiondetail: () => (
    <div className="skeleton skeleton--sessiondetail">
      <div className="skeleton__chip" />
      <div className="skeleton__title skeleton__title--bar" />
      <div className="skeleton__stats">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton__stat" />
        ))}
      </div>
      <div className="skeleton__block skeleton__block--short" />
      <div className="skeleton__block skeleton__block--short" />
    </div>
  ),
  /* The body under a header already drawn from the tapped row. */
  sessionbody: () => (
    <div className="skeleton skeleton--sessionbody">
      <div className="skeleton__stats">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="skeleton__stat" />
        ))}
      </div>
      <div className="skeleton__block skeleton__block--short" />
      <div className="skeleton__block skeleton__block--short" />
    </div>
  ),
  /* A single card-sized slot (Home's "next in your block" card while the
     run fetch is pending). */
  card: () => (
    <div className="skeleton skeleton--card">
      <div className="skeleton__block skeleton__block--card" />
    </div>
  ),
};

/**
 * The one loading language (MX5 / critic B6, MXF1). Skeletons reserve the
 * final layout and show AT ONCE. The barbell caption under a skeleton stays
 * hidden until the load has already taken about 2.5s, so a fast paint is
 * geometry only. The 400 ms hold-back still applies to the text/barbell tones.
 */
export function LoadingState({
  label = "Loading…",
  slowLabel,
  tone = "soft",
  delayed,
  variant = "list",
  rows = 3,
  caption = true,
}) {
  const holdBack = delayed ?? tone !== "skeleton";
  const { visible, slow } = useDelayedReveal(holdBack, SHOW_DELAY_MS, SLOW_DELAY_MS);
  const [skeletonSlow, setSkeletonSlow] = useState(false);
  useEffect(() => {
    if (tone !== "skeleton" || !caption) return undefined;
    const timer = setTimeout(() => setSkeletonSlow(true), 2500);
    return () => clearTimeout(timer);
  }, [tone, caption]);
  /* Page tone: remember where the crown rests, so the login screen's crown
     can start from it (the loader -> login hand-off). */
  const night = useArenaView();
  const showCoin = visible && tone === "page";
  /* The same node carries the easter egg: grab the crown and throw it. */
  const coinRef = useCrownThrow(showCoin);
  useLayoutEffect(() => {
    if (!showCoin || !coinRef.current) return undefined;
    const r = coinRef.current.getBoundingClientRect();
    noteLoaderCrown({ x: r.left + r.width / 2, y: r.top + 34 + 34, w: 100 });
    return stampLoaderCrown;
  }, [showCoin]);
  if (!visible) return null;

  const text = slow && slowLabel ? slowLabel : label;

  if (tone === "page") {
    const showSlow = slow && slowLabel;
    return (
      <div className={`loading-page${night ? " loading-page--night" : ""}`} role="status" aria-live="polite">
        <div className="loading-page__content">
          {/* The crown intro's coin, as the full-page wait: tossed and
              spinning over its own pixel shadow, wordmark underneath. */}
          <div className="loading-coin" aria-hidden="true" ref={coinRef}>
            <PixelCrown className="loading-coin__crown" />
            <span className="loading-coin__shadow" />
            <span className="crown-sparks" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="loading-page__mark loading-page__mark--under" aria-hidden="true">
            <span className="loading-page__wordmark" />
          </div>
          <div className="loading-page__text-wrap">
            <span
              className={`loading-page__text loading-page__text--primary${showSlow ? " loading-page__text--hidden" : ""}`}
            >
              {label}
            </span>
            {slowLabel ? (
              <span
                className={`loading-page__text loading-page__text--slow${showSlow ? " loading-page__text--visible" : ""}`}
              >
                {slowLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (tone === "skeleton") {
    const render = SKELETON_VARIANTS[variant] || SKELETON_VARIANTS.list;
    return (
      <div className="skeleton-wrap" role="status" aria-live="polite" aria-label={text}>
        {render({ rows })}
        {caption && skeletonSlow ? (
          <div className="skeleton__caption">
            <Barbell plates={2} inline />
            <span className="skeleton__caption-text">{slow && slowLabel ? slowLabel : label}</span>
          </div>
        ) : null}
      </div>
    );
  }

  if (tone === "card") {
    return (
      <div className="card">
        <div className="muted">{text}</div>
      </div>
    );
  }
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <Barbell plates={2} inline />
      <span className="loading-state__text">{text}</span>
    </div>
  );
}
