import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { registerCrownBoard, registerLoginCity, takeLoaderCrown, whenBootIntroEnds } from "../motion/crownIntroStore.js";
import { createCity } from "./cityEngine.js";
import "./login-city.css";

/* The walk must never strand a signed-in user behind a picture. */
const WALK_LIMIT_MS = 3500;
const FADE_MS = 200;

/**
 * Login and Register in the Arena look: the form in front of the arena and its
 * city (cityEngine.js). The crown comes in from whatever wait was on screen
 * before - the page loader's coin or the app-open intro - or drops from above.
 * The form is there and usable from the first moment; it only slides up.
 */
export function LoginCity({ tagline }) {
  const { pathname } = useLocation();
  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  const roomRef = useRef(null);
  const cityRef = useRef(null);
  const [waiting, setWaiting] = useState(true);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-arena", ""); // Layout's skin, from the first paint
    const city = createCity(canvasRef.current);
    cityRef.current = city;
    const view = () => ({ cardTop: cardRef.current.offsetTop, roomPx: roomRef.current.offsetHeight });
    city.layout(view());
    const arrive = (box) => {
      city.arrive(box);
      setWaiting(false);
    };
    const cancel = whenBootIntroEnds(arrive);
    if (!cancel) arrive(takeLoaderCrown());
    const unregister = registerLoginCity(() => ({ ...view(), card: cardRef.current }));
    const offBoard = registerCrownBoard({ takes: true });
    const onResize = () => city.layout(view());
    window.addEventListener("resize", onResize);
    const mo = new MutationObserver(() => city.recolor());
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-palette", "style"] });
    return () => {
      cancel?.();
      unregister();
      offBoard();
      window.removeEventListener("resize", onResize);
      mo.disconnect();
      city.destroy();
      cityRef.current = null;
      root.removeAttribute("data-arena");
    };
  }, []);

  /* Register's form is taller than Login's: the arena moves up to stay in view. */
  useLayoutEffect(() => {
    cityRef.current?.layout({ cardTop: cardRef.current.offsetTop, roomPx: roomRef.current.offsetHeight });
  }, [pathname]);

  return (
    <div className="auth-page auth-city" data-wait={waiting ? "" : undefined}>
      <canvas ref={canvasRef} className="auth-city__sky" role="img" aria-label="LogChamp" />
      <span ref={roomRef} className="auth-city__room" aria-hidden="true" />
      <div ref={cardRef} className="auth-city__card">
        <Outlet />
        <p className="muted small auth-tagline">{tagline}</p>
      </div>
    </div>
  );
}

/**
 * Signed in from the login city: the same picture on a canvas over the app, the
 * camera going down into the arena while the route changes underneath. The real
 * Home sheet rises at the end and the picture fades on the real stage. A route
 * without the open stage (a deep link, a workout in progress) just fades in.
 */
export function CityWalk({ view, onCovered, onDone }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const ghostRef = useRef(null);
  const endRef = useRef(null);
  const cbs = useRef({ onCovered, onDone });
  useEffect(() => {
    cbs.current = { onCovered, onDone };
  });

  useLayoutEffect(() => {
    const el = rootRef.current;
    let sheet = null;
    let ending = false;
    let fade = 0;
    // The form steps down out of the way: a copy, the real one leaves with its route.
    const box = view.card.getBoundingClientRect();
    const ghost = view.card.cloneNode(true);
    ghost.classList.add("auth-city__card--leaving");
    ghost.style.cssText = `top:${box.top}px;left:${box.left}px;width:${box.width}px`;
    ghostRef.current.replaceChildren(ghost);
    const measure = () => {
      if (window.location.pathname !== "/" || document.documentElement.dataset.arenaMode !== "open") return null;
      return document.querySelector(".arena-spacer")?.getBoundingClientRect().bottom ?? null;
    };
    const onSheet = (rise, edge) => {
      if (edge == null) return;
      const vh = window.innerHeight;
      const line = vh + (edge - vh) * rise;
      el.style.clipPath = `inset(0 0 ${vh - line}px 0)`;
      sheet = sheet || document.querySelector(".arena-sheet");
      if (sheet) sheet.style.transform = rise < 1 ? `translateY(${line - edge}px)` : "";
    };
    const end = () => {
      if (ending) return;
      ending = true;
      onSheet(1, measure());
      el.style.transition = `opacity ${FADE_MS}ms linear`;
      el.style.opacity = "0";
      fade = window.setTimeout(() => cbs.current.onDone(), FADE_MS);
    };
    endRef.current = end;
    let city = null;
    try {
      city = createCity(canvasRef.current);
      city.layout(view);
      city.walk({ measure, onSheet: (rise, edge) => !ending && onSheet(rise, edge), onDone: end });
    } catch {
      end(); // a canvas that will not start must never hold the app
    }
    cbs.current.onCovered();
    const limit = window.setTimeout(end, WALK_LIMIT_MS);
    return () => {
      window.clearTimeout(limit);
      window.clearTimeout(fade);
      city?.destroy();
      if (sheet) sheet.style.transform = "";
    };
  }, [view]);

  return (
    <div ref={rootRef} className="city-walk" role="presentation" onPointerDown={() => endRef.current?.()}>
      <canvas ref={canvasRef} className="auth-city__sky" aria-hidden="true" />
      <div ref={ghostRef} className="auth-page" aria-hidden="true" inert />
    </div>
  );
}
