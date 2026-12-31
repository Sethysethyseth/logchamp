import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import sunshine from "../../assets/sunshine.webp";
import { useTheme } from "../../context/ThemeContext.jsx";
import { SLOP_MAX, SLOP_NOTE_MAX } from "../../lib/slopCheck.js";
import { loadSlopDraft, saveSlopDraft, sendSlop, unsendSlop } from "../../lib/slopDraft.js";
import { setSunshineHidden, useSunshineHidden } from "../../lib/sunshine.js";
import { prefersReducedMotion } from "../../lib/useReducedMotion.js";
import { playSunshineTune, stopSunshineTune } from "../../lib/sunshineTune.js";
import { isGhostRoute } from "../../lib/tourGhost.js";
import { NAV_SECTIONS, sectionIndexOf } from "../motion/navOrder.js";
import { navTarget, scatterBar } from "../motion/pixelScatter.js";
import { useCrownThrow } from "../motion/useCrownThrow.js";
import { useSwipeDismiss } from "../motion/useSwipeDismiss.js";
import { playDunk, preloadDunk } from "./dunkPixels.js";
import { suckIntoProfile } from "./suckIntoProfile.js";
import "../../styles/whats-new-tour.css";
import "../../styles/slop-sun.css";

const SCORES = Array.from({ length: SLOP_MAX }, (_, i) => i + 1);
const THANKS_MS = 1600;
const GONE_MS = 7000;
const nothing = () => {};
/* The meter closes the way it opened: back into his head. */
const FOLD = [{ clipPath: "circle(130% at 23px 23px)" }, { clipPath: "circle(12px at 23px 23px)", opacity: 0.7 }];
const FOLD_MS = 220;
/* The meter, or its pixels, are back in his head. */
const GULP = [
  { transform: "scale(1)" },
  { transform: "scale(1.38, 1.2)", filter: "brightness(1.5)", offset: 0.3 },
  { transform: "scale(0.92, 1.08)", offset: 0.65 },
  { transform: "scale(1)" },
];
const GULP_MS = 460;

/* The note's pixels turn into the dunk (dunkPixels.js). Picture not there: they just
   scatter, and the button's fly to the Profile tab, because that is where he is. */
function breakNote(el, throwIt) {
  if (playDunk(el, throwIt)) return;
  scatterBar(el, { ...throwIt, accentSelector: ".btn", into: () => navTarget("/profile")?.icon });
}
const NOTE_SCATTER = { play: breakNote };

/**
 * "LeBron is gone". Drag it any way and it breaks into pixels, like the
 * resume-workout bar; left alone it does that by itself. Held, it waits.
 */
function GoneNote({ onGone, onUndo }) {
  const [held, setHeld] = useState(false);
  const { ref, handlers } = useSwipeDismiss({ onDismiss: onGone, scatter: NOTE_SCATTER });
  useEffect(preloadDunk, []);
  const goneRef = useRef(onGone);
  useEffect(() => {
    goneRef.current = onGone;
  });
  useEffect(() => {
    if (held) return undefined;
    const timer = window.setTimeout(() => {
      if (ref.current && !prefersReducedMotion()) breakNote(ref.current, { ux: 0, uy: 1 });
      goneRef.current();
    }, GONE_MS);
    return () => window.clearTimeout(timer);
  }, [held, ref]);

  return (
    <div
      ref={ref}
      className="slop-gone"
      role="status"
      data-no-tab-swipe=""
      data-no-arena-pull=""
      {...handlers}
      onPointerDown={(e) => {
        setHeld(true);
        handlers.onPointerDown(e);
      }}
      onPointerUp={(e) => {
        setHeld(false);
        handlers.onPointerUp(e);
      }}
      onPointerCancel={(e) => {
        setHeld(false);
        handlers.onPointerCancel(e);
      }}
    >
      <p className="slop-gone__line">
        <span>you just fucking killed him! nah just go to your profile and he&apos;ll be there.</span>
      </p>
      <button type="button" className="btn btn-secondary" onClick={onUndo}>
        Undo
      </button>
    </div>
  );
}

/**
 * The sunshine in the top left (Seth, Dec 26): press it on any page and the
 * meter slides out, 1 (straight slop) to 10 (wicked), with a box to type in. A score belongs to the page it
 * was given on; "Send it" sends every score and the note as one feedback row
 * (lib/slopCheck.js). What is typed is kept on the device, and one that did not
 * arrive goes out the next time the app opens (lib/slopDraft.js). Off the logging pages.
 * Swipe the open meter any way and it breaks into his colours and goes back
 * into his head, to a soft tune. Drag his head and it is thrown, like a crown
 * (useCrownThrow.js). "Hide LeBron" sends him down the drain into the Profile
 * tab, where he can be brought back (lib/sunshine.js).
 * `calling`: the update card just pointed here, so it shines until it is pressed.
 */
export function SlopSun({ userId, releaseId, calling, onAnswer }) {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [kept] = useState(() => loadSlopDraft(userId, releaseId));
  const [scores, setScores] = useState(kept?.scores ?? {});
  const [note, setNote] = useState(kept?.note ?? "");
  const failedId = useRef(null); // the one waiting on the device because it did not send
  const [sending, setSending] = useState("idle"); // idle | busy | sent | failed
  const [gone, setGone] = useState(false); // the "LeBron is gone" note
  const hidden = useSunshineHidden(releaseId);
  const faceRef = useRef(null);
  const poseRef = useRef(null);
  const gulp = () => poseRef.current?.animate(GULP, { duration: GULP_MS, easing: "ease-out" });

  const page = NAV_SECTIONS[sectionIndexOf(pathname)] || { key: "app", label: "LogChamp" };
  const score = scores[page.key];
  const something = Object.keys(scores).length > 0 || note.trim() !== "";
  const busy = sending === "busy";
  const shown = isGhostRoute(pathname) && !hidden;
  if (open && !shown) setOpen(false); // left for a workout: he is not open over the page you come back to
  if (gone && !isGhostRoute(pathname)) setGone(false); // nor is his note
  const sunRef = useCrownThrow(shown, { threshold: 6, onPlay: nothing });
  const { ref: panelRef, handlers: swipe } = useSwipeDismiss({
    onDismiss: () => {
      setOpen(false);
      playSunshineTune();
    },
    resetKey: open,
    scatter: {
      picture: () => faceRef.current,
      into: () => faceRef.current,
      onLand: gulp,
    },
  });

  function close() {
    const panel = panelRef.current;
    const done = () => setOpen(false);
    if (!panel || prefersReducedMotion()) {
      done();
      return;
    }
    if (panel.dataset.folding !== undefined) return;
    panel.dataset.folding = "";
    panel.animate(FOLD, { duration: FOLD_MS, easing: "ease-in", fill: "forwards" }).finished.then(() => {
      done();
      gulp();
    }, nothing);
  }
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      closeRef.current();
      sunRef.current?.focus({ preventScroll: true });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, sunRef]);

  useEffect(() => stopSunshineTune, []);

  useEffect(() => {
    if (sending !== "sent") return undefined;
    const timer = window.setTimeout(() => closeRef.current(), THANKS_MS);
    return () => window.clearTimeout(timer);
  }, [sending]);

  if (hidden && gone && isGhostRoute(pathname)) {
    return (
      <GoneNote
        onGone={() => setGone(false)}
        onUndo={() => {
          setGone(false);
          setSunshineHidden(releaseId, false);
        }}
      />
    );
  }
  if (!shown) return null;

  function hide() {
    suckIntoProfile(faceRef.current);
    setOpen(false);
    setGone(true);
    setSunshineHidden(releaseId, true);
  }

  /* Changed after it failed: what waits on the device is the old one, so it goes. */
  function change(next) {
    const now = { releaseId, scores, note, ...next };
    if (failedId.current) {
      unsendSlop(userId, failedId.current);
      failedId.current = null;
      setSending("idle");
    }
    setScores(now.scores);
    setNote(now.note);
    saveSlopDraft(userId, now);
  }

  async function send(e) {
    e.preventDefault();
    if (busy || !something) return;
    failedId.current ??= `${Date.now()}-${Math.random()}`;
    setSending("busy");
    try {
      await sendSlop(userId, { id: failedId.current, releaseId, scores, note }, theme);
      failedId.current = null;
      setScores({});
      setNote("");
      setSending("sent");
    } catch {
      setSending("failed");
    }
  }

  return (
    <div
      className={`slop-sun${open ? " slop-sun--open" : ""}${calling && !open ? " slop-sun--calling" : ""}`}
      data-no-tab-swipe=""
      data-no-arena-pull=""
    >
      <button
        type="button"
        ref={sunRef}
        className="slop-sun__btn"
        aria-label="Slop meter"
        aria-expanded={open}
        aria-controls="slop-sun-panel"
        onClick={() => {
          if (open) {
            close();
            return;
          }
          if (sending === "sent") setSending("idle");
          setOpen(true);
          onAnswer?.();
        }}
      >
        <span ref={poseRef} className="slop-sun__pose">
          <img ref={faceRef} data-crown="" className="slop-sun__face" src={sunshine} alt="" width={164} height={240} draggable={false} />
        </span>
      </button>
      {open ? (
        <form
          id="slop-sun-panel"
          className="slop-sun__panel"
          aria-label={`Slop meter, ${page.label}`}
          onSubmit={send}
          ref={panelRef}
          {...swipe}
        >
          {sending === "sent" ? (
            <p className="slop-sun__title" role="status">
              Got it. Thanks.
            </p>
          ) : (
            <>
              <div className="slop-sun__top">
                <p className="slop-sun__title">{page.label}</p>
                <button type="button" className="slop-sun__hide" onClick={hide}>
                  Hide LeBron
                </button>
              </div>
              <div className="wn-slop__row" role="group" aria-label="Rating, 1 slop to 10 wicked">
                {SCORES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`wn-slop__n${score >= n ? " wn-slop__n--on" : ""}`}
                    style={{ "--slop": `${((SLOP_MAX - n) / (SLOP_MAX - 1)) * 100}%`, "--n": n }}
                    aria-label={String(n)}
                    aria-pressed={score === n}
                    disabled={busy}
                    onClick={() => change({ scores: { ...scores, [page.key]: n } })}
                  >
                    {n}
                    {n === 1 || n === SLOP_MAX ? <small>{n === 1 ? "slop" : "wicked"}</small> : null}
                  </button>
                ))}
              </div>
              <textarea
                className="slop-sun__note"
                rows={3}
                maxLength={SLOP_NOTE_MAX}
                value={note}
                onChange={(e) => change({ note: e.target.value })}
                onPointerDown={(e) => e.stopPropagation()} // picking words here is not a swipe
                readOnly={busy}
                placeholder="Like it? Hate it? Want more of it?"
                aria-label="Your note"
                autoComplete="off"
              />
              <div className="slop-sun__foot">
                <span className="slop-sun__small" role={sending === "failed" ? "alert" : undefined}>
                  {sending === "failed" ? "Didn't send." : "Sent with your account."}
                </span>
                <button type="submit" className="btn" disabled={!something || busy}>
                  {busy ? "Sending..." : sending === "failed" ? "Try again" : "Send it"}
                </button>
              </div>
            </>
          )}
        </form>
      ) : null}
    </div>
  );
}
