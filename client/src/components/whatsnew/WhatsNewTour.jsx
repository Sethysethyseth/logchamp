import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { readArenaView } from "../../lib/arenaPref.js";
import { averageSlop, SLOP_MAX, SLOP_NOTE_MAX, slopReaction, slopVerdict } from "../../lib/slopCheck.js";
import { dropSlopDraft, loadSlopDraft, saveSlopDraft, sendSlop } from "../../lib/slopDraft.js";
import { usePhone } from "../../lib/usePhone.js";
import { GlyphIcon } from "../GlyphIcon.jsx";
import { TourPicture } from "./TourPicture.jsx";
import "../../styles/whats-new-tour.css";

/* Long enough to read what the app says back, short enough to stay one tap
   per feature. "Next" skips the wait. */
const REACT_MS = 950;
/* The buttons stay put while the card behind them changes, so a tap meant for
   the last card can land on the new one. After a card moved on by itself they
   take nothing for this long. */
const SETTLE_MS = 400;
const SCORES = Array.from({ length: SLOP_MAX }, (_, i) => i + 1);

/**
 * What's New as a tap-through (Seth, Dec 24): hello, one card per big thing,
 * a slop score out of 10 on each, done. A score moves you on by itself, so
 * the whole tour is one tap a card; scoring is never required. Scores go out
 * once, as one feedback row (lib/slopCheck.js): on "Send it", or when someone
 * who has scored something closes early. Until they arrive they are kept on
 * the device (lib/slopDraft.js). A tap outside does not close it: with
 * this much tapping that would mostly be a miss.
 *
 * `onClose` runs after the tour is done with, however it ended.
 */
export function WhatsNewTour({ release, onClose }) {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const phone = usePhone();
  const [kept] = useState(() => loadSlopDraft(userId, release.id));
  const [stops] = useState(() => release.tour.stops.filter((s) => !s.arenaOnly || readArenaView()));
  const [step, setStep] = useState(0); // 0 = hello, 1..n = stops, n + 1 = the end
  const [scores, setScores] = useState(kept?.scores || {});
  const [note, setNote] = useState(kept?.note || "");
  const [sending, setSending] = useState("idle"); // idle | busy | sent | failed
  const timer = useRef(0);
  const movedAt = useRef(-Infinity);
  const cardRef = useRef(null);
  const titleRef = useRef(null);

  const end = stops.length + 1;
  const stop = stops[step - 1] || null;
  const score = stop ? scores[stop.id] : undefined;
  const average = averageSlop(Object.values(scores));

  function go(to) {
    window.clearTimeout(timer.current);
    setStep(Math.max(0, Math.min(end, to)));
  }

  function rate(n) {
    setScores((prev) => ({ ...prev, [stop.id]: n }));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      movedAt.current = performance.now();
      setStep(step + 1);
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

  function close() {
    // Leaving early, or after a send that failed, still counts what was scored; nobody waits for it.
    if (something && (sending === "idle" || sending === "failed")) post().catch(() => {});
    onClose();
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

  useEffect(() => {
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
      window.clearTimeout(timer.current);
      document.body.style.overflow = overflow;
      if (before instanceof HTMLElement && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);

  // Each card announces itself, and the next Tab starts from its top.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, [step, sending === "sent"]); // eslint-disable-line react-hooks/exhaustive-deps

  const title = (text) => (
    <h2 id="wn-tour-title" ref={titleRef} tabIndex={-1} className="wn-tour__title">
      {text}
    </h2>
  );

  let body;
  let ask = null;
  let actions;
  if (step === 0) {
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title(release.tour.title)}
        {release.tour.lines.map((line) => (
          <p key={line} className="wn-tour__line">
            {line}
          </p>
        ))}
        <p className="wn-tour__small">
          1 = actually good. 10 = pure AI slop. Your scores come to us with your account on them. Be honest anyway.
        </p>
      </div>
    );
    actions = (
      <>
        <button type="button" className="btn btn-secondary" onClick={close}>
          Nah, I&apos;m good
        </button>
        <button type="button" className="btn wn-tour__main" onClick={() => go(1)}>
          Let&apos;s go
        </button>
      </>
    );
  } else if (stop) {
    body = (
      <>
        <TourPicture name={stop.picture} />
        <div className="wn-tour__words">
          {title(stop.title)}
          <p className="wn-tour__line">{phone ? stop.line : stop.wideLine || stop.line}</p>
        </div>
      </>
    );
    ask = (
      <div className="wn-slop" role="group" aria-label="How AI slop is this? 1 is good, 10 is pure slop">
        <p className="wn-slop__ask" role="status">
          {score ? slopReaction(score) : "How AI slop is this?"}
        </p>
        <div className="wn-slop__row">
          {SCORES.map((n) => (
            <button
              key={n}
              type="button"
              className={`wn-slop__n${score >= n ? " wn-slop__n--on" : ""}`}
              style={{ "--slop": `${((n - 1) / (SLOP_MAX - 1)) * 100}%` }}
              aria-pressed={score === n}
              onClick={() => rate(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="wn-slop__ends" aria-hidden="true">
          <span>good</span>
          <span>slop</span>
        </p>
      </div>
    );
    actions = (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => go(step - 1)}>
          Back
        </button>
        <button type="button" className="btn wn-tour__main" onClick={() => go(step + 1)}>
          {score ? "Next" : "Skip"}
        </button>
      </>
    );
  } else if (sending === "sent") {
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title("Got it. Thank you.")}
        <p className="wn-tour__line">We read every one. Now go lift something.</p>
      </div>
    );
    actions = (
      <button type="button" className="btn wn-tour__main" onClick={close}>
        Close
      </button>
    );
  } else {
    const busy = sending === "busy";
    if (sending === "failed") {
      ask = (
        <p className="wn-tour__error" role="alert">
          That didn&apos;t send. Give it another go.
        </p>
      );
    }
    body = (
      <div className="wn-tour__words wn-tour__words--big">
        {title("That's it. Told you it'd be quick.")}
        {average === null ? null : (
          <p className="wn-tour__total">
            <span className="wn-tour__average">{average}</span> / {SLOP_MAX} slop
          </p>
        )}
        <p className="wn-tour__line">{slopVerdict(average)}</p>
        <label className="wn-tour__note">
          <span>Anything else? Roast it. (Optional)</span>
          <textarea
            rows={2}
            maxLength={SLOP_NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            readOnly={busy}
            autoComplete="off"
          />
        </label>
        <Link className="wn-tour__more" to={`/profile/whats-new#${release.id}`} onClick={close}>
          Read all the details
        </Link>
      </div>
    );
    actions = (
      <>
        <button type="button" className="btn btn-secondary" onClick={() => busy || go(step - 1)} aria-disabled={busy}>
          Back
        </button>
        <button
          type="button"
          className="btn wn-tour__main"
          onClick={something ? () => void send() : close}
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
          <span className="wn-tour__dots" aria-hidden="true">
            {stops.map((s, i) => (
              <span
                key={s.id}
                className={`wn-tour__dot${i + 1 < step ? " wn-tour__dot--past" : ""}${i + 1 === step ? " wn-tour__dot--on" : ""}`}
              />
            ))}
          </span>
          {stop ? (
            <span className="visually-hidden">
              {step} of {stops.length}
            </span>
          ) : null}
          <button type="button" className="wn-tour__x" aria-label="Close" onClick={close}>
            <GlyphIcon name="close" size={22} />
          </button>
        </header>
        <div className="whats-new-card__scroll" key={sending === "sent" ? "sent" : step}>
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
