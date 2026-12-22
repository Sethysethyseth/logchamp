/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as authApi from "../api/authApi.js";
import { ApiError } from "../api/http.js";

const AuthContext = createContext(null);

/** Longest the boot loader waits for a sleeping server before showing login
 *  anyway. Long on purpose (Seth, Dec 22): the wait belongs on the throwable
 *  crown, not on a sign-in button that cannot work yet. */
const BOOT_WARM_CAP_MS = 75000;

function setStoredAuthToken(token) {
  try {
    if (typeof window === "undefined") return;
    if (!token) {
      window.localStorage.removeItem("authToken");
      return;
    }
    window.localStorage.setItem("authToken", token);
  } catch {
    // ignore storage failures (private mode, etc.)
  }
}

/**
 * Device-level "has logged in here before" hint. Every login/register stores
 * a token; logout (and a definitive /auth/me 401) clears it. Used to skip the
 * blocking boot spinner for visitors who can only ever end up at /login.
 */
export function hasStoredAuthToken() {
  try {
    if (typeof window === "undefined") return false;
    const t = window.localStorage.getItem("authToken");
    return Boolean(t && t.trim());
  } catch {
    return false;
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  /** Bumped when a newer auth operation should win over in-flight /auth/me. */
  const authEpochRef = useRef(0);
  /** True while tearing down the server session so no /auth/me result re-applies a user. */
  const loggingOutRef = useRef(false);
  /** The boot's DB warm-up (capped). Any refresh that would end the boot wait
   *  headed for /login waits on it - not just the boot call, because on load
   *  `pageshow` starts a second /auth/me that supersedes the boot one and so
   *  is the call that actually settles authLoading. */
  const bootHoldRef = useRef(null);
  /** True until the first session check has settled. */
  const bootingRef = useRef(true);

  const refreshSession = useCallback(async () => {
    if (loggingOutRef.current) {
      setAuthLoading(false);
      return null;
    }
    const epoch = ++authEpochRef.current;
    let signedIn = false;
    try {
      let data;
      try {
        data = await authApi.me();
      } catch (err) {
        /* On boot, only a 401 means signed out. Any other failure is a server
           still waking: wait for it, then ask once more, so a signed-in user
           is not dropped on the login form. */
        if (!bootingRef.current || (err instanceof ApiError && err.status === 401)) throw err;
        await bootHoldRef.current;
        if (loggingOutRef.current || authEpochRef.current !== epoch) return null;
        data = await authApi.me();
      }
      if (loggingOutRef.current || authEpochRef.current !== epoch) {
        return data?.user ?? null;
      }
      setCurrentUser(data.user);
      signedIn = Boolean(data?.user);
      return data.user;
    } catch (err) {
      if (loggingOutRef.current || authEpochRef.current !== epoch) {
        return null;
      }
      if (err instanceof ApiError && err.status === 401) {
        // The http layer already retried with the stored Bearer token, so a
        // 401 here means both cookie and token are dead - drop the token so
        // hasStoredAuthToken() stays an honest boot hint.
        setStoredAuthToken(null);
        setCurrentUser(null);
        return null;
      }
      setCurrentUser(null);
      return null;
    } finally {
      // Boot, headed for /login: the session check can answer before the
      // database wakes (no session = no query), which moved the cold wait
      // onto the sign-in button. Hold the crown loader until the warm-up
      // ping lands too, capped, so the wait is spent where the crown is.
      if (!signedIn && bootHoldRef.current) await bootHoldRef.current;
      // A superseded call must not end the boot wait: on load, pageshow starts
      // a second /auth/me, and clearing authLoading here while currentUser is
      // still null bounced signed-in users through /login. Whoever bumped the
      // epoch (a newer refresh, login, register, logout) settles it instead.
      if (!loggingOutRef.current && authEpochRef.current === epoch) {
        bootingRef.current = false;
        setAuthLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    const cap = setTimeout(() => stop.abort(), BOOT_WARM_CAP_MS);
    const warmed = authApi.warm({ signal: stop.signal });
    bootHoldRef.current = warmed;
    void warmed.then(() => {
      clearTimeout(cap);
      if (bootHoldRef.current === warmed) bootHoldRef.current = null;
    });
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    let lastVisibleRefresh = 0;
    function onBecameVisible() {
      if (typeof document === "undefined" || document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastVisibleRefresh < 2500) return;
      lastVisibleRefresh = now;
      void refreshSession();
    }
    document.addEventListener("visibilitychange", onBecameVisible);
    window.addEventListener("pageshow", onBecameVisible);
    return () => {
      document.removeEventListener("visibilitychange", onBecameVisible);
      window.removeEventListener("pageshow", onBecameVisible);
    };
  }, [refreshSession]);

  useEffect(() => {
    function onUnauthorized() {
      setCurrentUser(null);
      if (bootingRef.current) return; // the boot check settles the wait itself
      setAuthLoading(false);
    }
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async ({ login, password }) => {
    let data;
    try {
      data = await authApi.login({ login, password });
    } catch (err) {
      /* An answer from the API (wrong password, rate limit) stands. No answer
         at all is a server that fell asleep behind an open form: wake it and
         try once more instead of showing "Failed to fetch". */
      if (err instanceof ApiError) throw err;
      const stop = new AbortController();
      const cap = setTimeout(() => stop.abort(), BOOT_WARM_CAP_MS);
      await authApi.warm({ signal: stop.signal });
      clearTimeout(cap);
      data = await authApi.login({ login, password });
    }
    authEpochRef.current += 1;
    setStoredAuthToken(data.token);
    setCurrentUser(data.user);
    setAuthLoading(false);
    return data.user;
  }, []);

  const register = useCallback(async ({ email, password, username }) => {
    const data = await authApi.register({ email, password, username });
    authEpochRef.current += 1;
    setStoredAuthToken(data.token);
    setCurrentUser(data.user);
    setAuthLoading(false);
    return data.user;
  }, []);

  const setUsername = useCallback(async (username) => {
    const data = await authApi.setUsername({ username });
    authEpochRef.current += 1;
    setCurrentUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    loggingOutRef.current = true;
    authEpochRef.current += 1;
    setStoredAuthToken(null);
    setCurrentUser(null);
    setAuthLoading(false);
    try {
      await authApi.logout();
    } catch {
      // Still logged out locally; cookie may already be gone or network failed.
    } finally {
      authEpochRef.current += 1;
      loggingOutRef.current = false;
    }
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      authLoading,
      login,
      register,
      setUsername,
      logout,
      refreshSession,
    }),
    [currentUser, authLoading, login, register, setUsername, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

