import { useCallback, useEffect, useRef, useState } from "react";

/**
 * One thing being done at a time on a page of saved things: which one
 * (`key`), what (`action`), and how it went. `act` runs `fn`; what it throws
 * becomes `error`.
 */
export function useActing() {
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [acting, setActing] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const say = useCallback((text) => {
    setError(null);
    setSuccess(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSuccess(null), 4000);
  }, []);

  const act = useCallback(async (key, action, fn) => {
    setError(null);
    setSuccess(null);
    setActing({ key, action });
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setActing(null);
    }
  }, []);

  return { error, setError, success, say, act, key: acting?.key ?? null, action: acting?.action ?? null, busy: acting != null };
}
