import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import * as analyticsApi from "../../api/analyticsApi.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { peekRuns } from "../../lib/analyticsSessionCache.js";
import { useArenaView } from "../../lib/arenaPref.js";
import { holdArenaTour } from "../../lib/arenaTour.js";
import { averageSlop, SLOP_MAX, SLOP_NOTE_MAX } from "../../lib/slopCheck.js";
import { dropSlopDraft, loadSlopDraft, saveSlopDraft, sendSlop } from "../../lib/slopDraft.js";
import { nextPlace, nextStop, prevPlace, stopsFor } from "../../lib/tourSteps.js";
import { pullUpPage } from "../../lib/glance.js";
import { startUnderTabs } from "../../lib/pinnedTabs.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { useGuardedNav } from "../../lib/useGuardedNav.js";
import { ExercisePicker } from "../blocks/builder/ExercisePicker.jsx";
import { GlyphIcon } from "../GlyphIcon.jsx";
import "../../styles/whats-new-tour.css";

/* Long enough to see the score light up. "Next" skips the wait. */
const REACT_MS = 450;
/* The buttons stay put while the card behind them changes, so a tap meant for
   the last card can land on the new one. After a card moved on by itself they
   take nothing for this long. */
const SETTLE_MS = 400;
const SCORES = Array.from({ length: SLOP_MAX }, (_, i) => i + 1);

/* A page rides in, and only then is pulled up: that long, then look for it this often. */
const ARRIVE_MS = 650;
const LOOK_MS = 150;
const GIVE_UP_MS = 6000;

/** Pull the page a beat just opened up to the part it talks about. False while that is still loading. */
function bringUp(beat) {
  if (!beat.view) {
    if (document.querySelector("[data-glance]")) pullUpPage();
    return true;
  }
  const view = document.querySelector("[data-pinned-tabs] ~ .analytics-view");
  if (!view) return false;
  startUnderTabs(view, prefersReducedMotion() ? "auto" : "smooth");
  return true;
}

/** Has this person ever started a block? No until we know. */
function useHasBlocks() {
  const [has, setHas] = useState(() => (peekRuns()?.length ?? 0) > 0);
  useEffect(() => {
    let gone = false;
    analyticsApi
      .getBlockRuns()
      .then((data) => gone || setHas((data?.runs?.length ?? 0) > 0))
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, []);
  return has;
}

/**
 * What's New as a walk through the real app (Seth, Dec 25: you can't tell how
 * slop it is from a picture). Hello and the end are a dialog over the page. In
 * between, each beat opens its real screen and a small card rides along above
 * the nav: the page behind it scrolls, swipes and takes taps as always, so the
 * card is not modal. A score covers the whole stop and moves you on by itself;
 * scoring is never required. Scores go out once, as one feedback row
 * (lib/slopCheck.js): on "Send it", or when someone who has scored something
 * closes early. Until they arrive they are kept on the device
 * (lib/slopDraft.js). A tap outside does not close it.
 *
 * It ends on the page it started from, unless you walked off by yourself.
 * `onClose(helped)` runs after the tour is done with, however it ended: helped
 * = scored something, wrote something, or got to the end.
 */
export function WhatsNewTour({ release, onClose }) {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const { tryNavigate } = useGuardedNav();
  const here = useLocation();
  const [home] = useState(() => here.pathname + here.search);
  const sentTo = useRef(here.pathname); // the page the tour last opened
  const [kept] = useState(() => loadSlopDraft(userId, release.id));
  const stops = stopsFor(release.tour.stops, { arena: useArenaView(), blocks: useHasBlocks() });
  const [place, setPlace] = useState("hello");
  const [folded, setFolded] = useState(false);
  const [trying, setTrying] = useState(false);
  const [scores, setScores] = useState(kept?.scores || {});
  const [note, setNote] = useState(kept?.note || "");
  const [sending, setSending] = useState("idle"); // idle | busy | sent | failed
  const timer = useRef(0);
  const movedAt = useRef(-Infinity);
  const cardRef = useRef(null);
  const titleRef = useRef(null);
  const finished = useRef(false);

  const stop = typeof place === "object" ? stops.find((s) => s.id === place.stop) || null : null;
  const beat = stop?.beats[place.beat] || null;
  const docked = Boolean(beat);
  const score = stop ? scores[stop.id] : undefined;
  const average = averageSlop(Object.values(scores));

  function visit(to, state) {
    sentTo.current = to.split("?")[0];
    tryNavigate(to, state ? { state } : undefined);
  }

  /** Back where they were, unless they have left the tour's page themselves. */
  function goHome() {
    holdArenaTour(false);
    if (here.pathname !== sentTo.current) return;
    // Naming the page again with this state ends its edit mode.
    if (beat?.edit) visit(home, { editLayout: false });
    else if (here.pathname + here.search !== home) visit(home);
  }

  function go(to) {
    window.clearTimeout(timer.current);
    setPlace(to);
    setFolded(false);
    if (to === "end") finished.current = true;
    const next = typeof to === "object" ? stops.find((s) => s.id === to.stop).beats[to.beat] : null;
    if (!next) {
      goHome();
      return;
    }
    visit(next.to, next.edit ? { editLayout: true } : null);
    holdArenaTour(Boolean(next.arena));
  }
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  function rate(n) {
    setScores((prev) => ({ ...prev, [stop.id]: n }));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      movedAt.current = performance.now();
      goRef.current(nextStop(stops, place));
    }, REACT_MS);
  }

  function ignoreLateTap(e) {
    if (performance.now() - movedAt.current < SETTLE_MS) e.stopPropagation();
  }

  const something = average !== null || note.trim() !== "";
  useEffect(() => {
    if (something) saveSlopDraft(userId, { releaseId: release.id, scores, note });
    else dropSlopDraft(userId, release.id);
  }, [something, userId, release.id, scores, note]);

  const post = () => sendSlop(userId, { releaseId: release.id, scores, note }, theme);

  function close({ stay = false } = {}) {
    // Leaving early, or after a send that failed, still counts what was scored; nobody waits for it.
    if (something && (sending === "idle" || sending === "failed")) post().catch(() => {});
    if (docked && !stay) goHome();
    onClose(something || finished.current);
  }

  async function send() {
    if (sending === "busy") return;
    setSending("busy");
    try {
      await post();
      setSending("sent");
    } catch {
      setSending("failed");
    }
  }

  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  // The dialog (hello, the end) holds the page still; the card on a page does not.
  useEffect(() => {
    if (docked) return undefined;
    const before = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    function onKeyDown(e) {
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab") return;
      // Keep Tab inside the card: the page is still there underneath.
      const items = cardRef.current?.querySelectorAll("button:not(:disabled), a[href], textarea");
      if (!items?.length) return;
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      const inside = cardRef.current.contains(document.activeElement);
      if (inside && document.activeElement !== edge && document.activeElement !== titleRef.current) return;
      if (inside && document.activeElement === titleRef.current && !e.shiftKey) return;
      e.preventDefault();
      (e.shiftKey ? items[items.length - 1] : items[0]).focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      if (before instanceof HTMLElement && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [docked]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      holdArenaTour(false);
    },
    []
  );

  // Room for our card: the page's last card scrolls clear of it, and the arena stands on top of it.
  const inArena = Boolean(beat?.arena);
  useLayoutEffect(() => {
    if (!docked) return undefined;
    const root = document.documentElement;
    const card = cardRef.current;
    const measure = () => root.style.setProperty("--wn-card-h", `${card.offsetHeight}px`);
    root.dataset.wnWalk = inArena ? "arena" : "";
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--wn-card-h");
      delete root.dataset.wnWalk;
    };
  }, [docked, inArena]);

  // The card covers the bottom of the screen, so the page comes up to meet it. Never against a finger.
  useEffect(() => {
    if (!beat || beat.arena || beat.edit) return undefined;
    const began = performance.now();
    let look = window.setTimeout(function again() {
      if (bringUp(beat) || performance.now() - began > GIVE_UP_MS) return;
      look = window.setTimeout(again, LOOK_MS);
    }, ARRIVE_MS);
    const stop = (e) => {
      if (!cardRef.current?.contains(e.target)) window.clearTimeout(look);
    };
    const kinds = ["pointerdown", "wheel", "touchstart"];
    kinds.forEach((k) => window.addEventListener(k, stop, { passive: true }));
    return () => {
      window.clearTimeout(look);
      kinds.forEach((k) => window.removeEventListener(k, stop));
    };
  }, [beat]);

  // Each card announces itself, and the next Tab starts from its top.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [place, sending === "sent"]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = (text) => (
    <h2 id="wn-tour-title" ref={titleRef} tabIndex={-1} className="wn-tour__title">
      {text}
    </h2>
  );

  let body;
  let ask = null;
  let actions;
  if (place === "hello") {
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title(release.tour.title)}
        {release.tour.lines.map((line) => (
          <p key={line} className="wn-tour__line">
            {line}
          </p>
        ))}
      </div>
    );
    actions = (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => close()}>
          Nah, I&apos;m good
        </button>
        <button type="button" className="btn wn-tour__main" onClick={() => go(nextPlace(stops, place))}>
          Let&apos;s go
        </button>
      </>
    );
  } else if (docked) {
    const back = () => go(prevPlace(stops, place));
    const next = () => go(nextPlace(stops, place));
    const lastBeat = place.beat + 1 === stop.beats.length;
    const foldName = folded ? "Show the card" : "Fold the card";
    return createPortal(
      <>
        <section
          className={`wn-walk${folded ? " wn-walk--folded" : ""}${beat.edit ? " wn-walk--top" : ""}`}
          aria-labelledby="wn-tour-title"
          data-no-tab-swipe=""
          data-no-arena-pull=""
          ref={cardRef}
        >
          <Dashes stops={stops} place={place} />
          <header className="wn-walk__top">
            <button type="button" className="wn-tour__x" aria-label="Back" onClick={back}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M14.5 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            </button>
            {title(stop.title)}
            <span className="visually-hidden">
              {stops.indexOf(stop) + 1} of {stops.length}
            </span>
            <button
              type="button"
              className="wn-tour__x wn-walk__fold"
              aria-label={foldName}
              aria-expanded={!folded}
              onClick={() => setFolded((f) => !f)}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.5" />
              </svg>
            </button>
            <button type="button" className="wn-tour__x" aria-label="Close" onClick={() => close()}>
              <GlyphIcon name="close" size={22} />
            </button>
          </header>
          {folded ? null : (
            <div className="wn-walk__foot" onClickCapture={ignoreLateTap}>
              <div className="wn-walk__say">
                <p className="wn-tour__line" key={`${stop.id}-${place.beat}`}>
                  {beat.line}
                </p>
                {beat.tryIt === "search" ? (
                  <button type="button" className="btn btn-secondary" onClick={() => setTrying(true)}>
                    Try it
                  </button>
                ) : null}
                <button type="button" className="btn" onClick={next}>
                  {lastBeat && !score ? "Skip" : "Next"}
                </button>
              </div>
              <div className="wn-slop__row" role="group" aria-label="Score, 1 good to 10 slop">
                {SCORES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`wn-slop__n${score >= n ? " wn-slop__n--on" : ""}`}
                    style={{ "--slop": `${((n - 1) / (SLOP_MAX - 1)) * 100}%` }}
                    aria-label={String(n)}
                    aria-pressed={score === n}
                    onClick={() => rate(n)}
                  >
                    {n}
                    {n === 1 || n === SLOP_MAX ? <small>{n === 1 ? "good" : "slop"}</small> : null}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        {trying ? (
          <div className="bk wn-walk__try">
            <ExercisePicker open title="Search" onClose={() => setTrying(false)} onPick={() => setTrying(false)} />
          </div>
        ) : null}
      </>,
      document.body
    );
  } else if (sending === "sent") {
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title("Got it. Thanks.")}
      </div>
    );
    actions = (
      <button type="button" className="btn wn-tour__main" onClick={() => close()}>
        Close
      </button>
    );
  } else {
    const busy = sending === "busy";
    if (sending === "failed") {
      ask = (
        <p className="wn-tour__error" role="alert">
          Didn&apos;t send.
        </p>
      );
    }
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title("That's it")}
        {average === null ? null : (
          <p className="wn-tour__total">
            <span className="wn-tour__average">{average}</span> / {SLOP_MAX} slop
          </p>
        )}
        <label className="wn-tour__note">
          <span>Anything else?</span>
          <textarea
            rows={2}
            maxLength={SLOP_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            readOnly={busy}
            autoComplete="off"
          />
        </label>
        <p className="wn-tour__small">Sent with your account.</p>
        <Link className="wn-tour__more" to={`/profile/whats-new#${release.id}`} onClick={() => close({ stay: true })}>
          All the details
        </Link>
      </div>
    );
    actions = (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => busy || go(prevPlace(stops, place))} aria-disabled={busy}>
          Back
        </button>
        <button
          type="button"
          className="btn wn-tour__main"
          onClick={something ? () => void send() : () => close()}
          aria-disabled={busy}
        >
          {!something ? "Done" : busy ? "Sending..." : sending === "failed" ? "Try again" : "Send it"}
        </button>
      </>
    );
  }

  // On <body>: a page can be mid-slide, and a moving parent would drag the card along.
  return createPortal(
    <div className="whats-new-overlay wn-tour" role="dialog" aria-modal="true" aria-labelledby="wn-tour-title">
      <div className="whats-new-card card wn-tour__card" ref={cardRef}>
        <header className="wn-tour__top">
          <Dashes stops={stops} place={place} />
          <button type="button" className="wn-tour__x" aria-label="Close" onClick={() => close()}>
            <GlyphIcon name="close" size={22} />
          </button>
        </header>
        <div className="whats-new-card__scroll" key={sending === "sent" ? "sent" : place}>
          <div className="wn-tour__step">{body}</div>
        </div>
        {/* Pinned, so the scores are in the same place on every card and never below the fold. */}
        <footer className="wn-tour__foot" onClickCapture={ignoreLateTap}>
          {ask}
          <div className="wn-tour__actions">{actions}</div>
        </footer>
      </div>
    </div>,
    document.body
  );
}

/** One dash per stop; a stop with several beats fills up as you go. */
function Dashes({ stops, place }) {
  const now = place === "hello" ? -1 : place === "end" ? stops.length : stops.findIndex((s) => s.id === place.stop);
  const part = (i) => (i < now ? 1 : i > now ? 0 : (place.beat + 1) / stops[i].beats.length);
  return (
    <span className="wn-tour__dots" aria-hidden="true">
      {stops.map((s, i) => (
        <span key={s.id} className="wn-tour__dot" style={{ "--part": part(i) }} />
      ))}
    </span>
  );
}
