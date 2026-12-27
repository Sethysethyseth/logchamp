import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import sunshine from "../../assets/sunshine.webp";
import { WhatsNewReleaseSections } from "./WhatsNewContent.jsx";
import "../../styles/whats-new-tour.css";
import "../../styles/slop-sun.css";

/**
 * The pop-up for a release with a `hello`: that message, which points at the
 * sunshine in the corner (SlopSun.jsx), then the list of what is new. On
 * <body>, because a page can be mid-slide and a moving parent would drag the
 * card along.
 */
export function UpdateHello({ release, onClose }) {
  const cardRef = useRef(null);
  const mainRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    mainRef.current?.focus({ preventScroll: true });
    function onKeyDown(e) {
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab") return;
      // Two things to tab between: keep it inside the card.
      const items = [...cardRef.current.querySelectorAll("button, a[href]")];
      const at = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      if (before instanceof HTMLElement && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="whats-new-overlay wn-tour" role="dialog" aria-modal="true" aria-labelledby="update-hello-title">
      <div className="whats-new-card card wn-tour__card update-hello" ref={cardRef}>
        <div className="whats-new-card__scroll">
          <div className="wn-tour__step update-hello__body">
            <img className="update-hello__sun" src={sunshine} alt="" width={164} height={240} />
            <p className="wn-tour__line update-hello__line">{release.hello}</p>
            <div className="update-hello__list">
              <h2 id="update-hello-title" className="wn-tour__title">
                What&apos;s new
              </h2>
              <WhatsNewReleaseSections release={release} />
              <Link className="wn-tour__more" to={`/profile/whats-new#${release.id}`} onClick={onClose}>
                All the details
              </Link>
            </div>
          </div>
        </div>
        <footer className="wn-tour__foot">
          <div className="wn-tour__actions">
            <button type="button" className="btn wn-tour__main" ref={mainRef} onClick={onClose}>
              Got it
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
}
