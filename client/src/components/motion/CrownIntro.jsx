import { useEffect, useRef, useState } from "react";
import { readArenaView } from "../../lib/arenaPref.js";
import { hasStoredAuthToken, useAuth } from "../../context/AuthContext.jsx";
import wordmarkWhite from "../../assets/brand/wordmark_white.png";
import { CityWalk } from "../arena/LoginCity.jsx";
import crownMask from "../../assets/brand/wordmark_crown_mask.png";
import { startCrownIntro } from "./crownIntroEngine.js";
import { PixelCrown } from "./PixelCrown.jsx";
import { useCrownThrow } from "./useCrownThrow.js";
import {
  claimBootIntro,
  crownBoard,
  endBootIntro,
  loginCityView,
  prefersReducedMotion,
  registerCrownIntroHost,
} from "./crownIntroStore.js";
import "./crown-intro.css";

const STALL_MS = 1500;
const SLOW_MS = 4000;
const GRAB_PAD = 22; // px around the crown that still counts as the crown

/* Boot plays for someone who has signed in on this device before - a first
   visitor only ever lands on the login form, and that must not wait. The
   connector hand-off is a utility screen, not an app open. */
function shouldPlayBoot() {
  if (typeof window === "undefined") return false;
  if (prefersReducedMotion() || !hasStoredAuthToken()) return false;
  const { pathname, search } = window.location;
  if (pathname.startsWith("/connector") || search.includes("external_auth_id")) return false;
  return true;
}

/* The login page's own crown, in viewport px - the ribbons lift off it. */
function loginCrownRect() {
  const mark = document.querySelector(".auth-shell .wordmark");
  if (!mark) return null;
  const r = mark.getBoundingClientRect();
  if (!r.width) return null;
  const k = r.width / 1024;
  return { x: r.left + 438 * k, y: r.top + 8 * k, w: 100 * k, h: 66 * k };
}

/**
 * The crown intro overlay (MX). Two triggers, one animation:
 * - "boot": a cold app open on a device that has signed in before. It covers
 *   the session check and its spin repeats until that check answers.
 *   In the Arena look the crown then lands on the scoreboard and the room opens
 *   around it; on a login screen it flies into that screen's city.
 * - "login": right after a successful sign-in or registration (Classic look).
 * - "walk": the same moment from the login city: the camera walks into the arena.
 * Press the crown and it is the loader's throwable crown (useCrownThrow): the
 * intro waits for it to land. A tap anywhere else skips. Reduced motion: it
 * never mounts.
 */
export function CrownIntroHost() {
  const { authLoading } = useAuth();
  const [intro, setIntro] = useState(() =>
    shouldPlayBoot() && claimBootIntro() ? { id: 0, mode: "boot", origin: null } : null
  );
  const [slow, setSlow] = useState(false);
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const coveredRef = useRef(null);
  const readyRef = useRef(false);

  /* The canvas draws the crown, so a press on it swaps in a real one of the
     same size in the same place, and that one is thrown. */
  const canGrab = (e) => {
    const box = engineRef.current?.crownBox();
    const toy = toyRef.current?.querySelector("[data-crown]");
    const hit =
      box &&
      toy &&
      e.clientX >= box.x - GRAB_PAD &&
      e.clientX <= box.x + box.w + GRAB_PAD &&
      e.clientY >= box.y - GRAB_PAD &&
      e.clientY <= box.y + box.h + GRAB_PAD;
    if (!hit) {
      engineRef.current?.skip();
      return false;
    }
    toy.style.left = `${box.x}px`;
    toy.style.top = `${box.y}px`;
    toy.style.width = `${box.w}px`;
    toy.style.height = `${box.h}px`;
    return true;
  };
  const toyRef = useCrownThrow(intro, {
    canGrab,
    onPlay: (on) => engineRef.current?.setCrownAway(on),
  });

  useEffect(() => {
    readyRef.current = !authLoading;
  }, [authLoading]);

  useEffect(
    () =>
      registerCrownIntroHost((onCovered, nextUrl) => {
        document.activeElement?.blur?.(); // drop the keyboard
        coveredRef.current = onCovered;
        const view = nextUrl.startsWith("/connector") ? null : loginCityView();
        if (view) {
          setIntro((cur) => ({ id: (cur?.id ?? 0) + 1, mode: "walk", view }));
          return;
        }
        setIntro((cur) => ({ id: (cur?.id ?? 0) + 1, mode: "login", origin: loginCrownRect() }));
      }),
    []
  );

  useEffect(() => {
    if (!intro || intro.mode === "walk") return undefined;
    const root = rootRef.current;
    const end = (box) => {
      engineRef.current = null;
      if (intro.mode === "boot") endBootIntro(box);
      setSlow(false);
      setIntro(null);
    };
    let engine;
    let framed = false;
    try {
      engine = startCrownIntro({
        canvas: canvasRef.current,
        mode: intro.mode,
        origin: intro.origin,
        landing: () => (intro.mode === "boot" ? crownBoard() || (readArenaView() ? "soon" : null) : null),
        isReady: () => intro.mode !== "boot" || readyRef.current,
        wordmarkSrc: wordmarkWhite,
        crownSrc: crownMask,
        onFirstFrame: () => {
          framed = true;
          root?.classList.remove("crown-intro--solid");
        },
        onCovered: () => {
          coveredRef.current?.();
          coveredRef.current = null;
        },
        onDone: end,
      });
    } catch {
      /* A canvas that will not start must never strand the app behind it. */
      coveredRef.current?.();
      coveredRef.current = null;
      end();
      return undefined;
    }
    engineRef.current = engine;
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    /* No frame at all (a background tab, a stalled compositor): the intro
       is a nicety, so it steps aside rather than sit over the app. */
    const stallTimer = setTimeout(() => {
      if (framed) return;
      engine.stop();
      coveredRef.current?.();
      coveredRef.current = null;
      end();
    }, STALL_MS);
    return () => {
      clearTimeout(slowTimer);
      clearTimeout(stallTimer);
      engine.stop();
    };
  }, [intro]);

  if (!intro) return null;
  if (intro.mode === "walk") {
    return (
      <CityWalk
        key={intro.id}
        view={intro.view}
        onCovered={() => {
          coveredRef.current?.();
          coveredRef.current = null;
        }}
        onDone={() => setIntro(null)}
      />
    );
  }
  return (
    <div
      ref={rootRef}
      className={`crown-intro${intro.mode === "boot" ? " crown-intro--solid" : ""}`}
      role="presentation"
    >
      <canvas ref={canvasRef} className="crown-intro__canvas" aria-hidden="true" />
      <div ref={toyRef} className="crown-intro__grab" aria-hidden="true">
        <PixelCrown className="crown-intro__toy" />
      </div>
      {intro.mode === "boot" && slow && authLoading ? (
        <p className="crown-intro__slow" role="status">
          Taking longer than usual…
        </p>
      ) : null}
    </div>
  );
}
