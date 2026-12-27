import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import sunshine from "../../assets/sunshine.webp";
import { useTheme } from "../../context/ThemeContext.jsx";
import { SLOP_MAX, SLOP_NOTE_MAX } from "../../lib/slopCheck.js";
import { saveSlopDraft, sendSlop } from "../../lib/slopDraft.js";
import { isGhostRoute } from "../../lib/tourGhost.js";
import { NAV_SECTIONS, sectionIndexOf } from "../motion/navOrder.js";
import "../../styles/whats-new-tour.css";
import "../../styles/slop-sun.css";

const SCORES = Array.from({ length: SLOP_MAX }, (_, i) => i + 1);
const THANKS_MS = 1600;

/**
 * The sunshine in the top left (Seth, Dec 26): press it on any page and the
 * meter slides out, 1 (straight slop) to 10 (wicked), with a box to type in. A score belongs to the page it
 * was given on; "Send it" sends every score and the note as one feedback row
 * (lib/slopCheck.js). One that did not arrive waits on the device and goes out
 * the next time the app opens (lib/slopDraft.js). Off the logging pages.
 * `calling`: the update card just pointed here, so it shines for a moment.
 */
export function SlopSun({ userId, releaseId, calling }) {
  const { pathname } = useLocation();
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scores, setScores] = useState({});
  const [note, setNote] = useState("");
  const [sending, setSending] = useState("idle"); // idle | busy | sent | failed
  const sunRef = useRef(null);

  const page = NAV_SECTIONS[sectionIndexOf(pathname)] || { key: "app", label: "LogChamp" };
  const score = scores[page.key];
  const something = Object.keys(scores).length > 0 || note.trim() !== "";
  const busy = sending === "busy";
  const shown = isGhostRoute(pathname);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key !== "Escape") return;
      setOpen(false);
      sunRef.current?.focus({ preventScroll: true });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (sending !== "sent") return undefined;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setSending("idle");
    }, THANKS_MS);
    return () => window.clearTimeout(timer);
  }, [sending]);

  if (!shown) return null;

  async function send(e) {
    e.preventDefault();
    if (busy || !something) return;
    const draft = { releaseId, scores, note };
    setSending("busy");
    saveSlopDraft(userId, draft);
    try {
      await sendSlop(userId, draft, theme);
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
        onClick={() => setOpen((o) => !o)}
      >
        <img className="slop-sun__face" src={sunshine} alt="" width={164} height={240} draggable={false} />
      </button>
      {open ? (
        <form id="slop-sun-panel" className="slop-sun__panel" aria-label={`Slop meter, ${page.label}`} onSubmit={send}>
          {sending === "sent" ? (
            <p className="slop-sun__title" role="status">
              Got it. Thanks.
            </p>
          ) : (
            <>
              <p className="slop-sun__title">{page.label}</p>
              <div className="wn-slop__row" role="group" aria-label="Rating, 1 slop to 10 wicked">
                {SCORES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`wn-slop__n${score >= n ? " wn-slop__n--on" : ""}`}
                    style={{ "--slop": `${((SLOP_MAX - n) / (SLOP_MAX - 1)) * 100}%` }}
                    aria-label={String(n)}
                    aria-pressed={score === n}
                    disabled={busy}
                    onClick={() => setScores((prev) => ({ ...prev, [page.key]: n }))}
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
                onChange={(e) => setNote(e.target.value)}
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
