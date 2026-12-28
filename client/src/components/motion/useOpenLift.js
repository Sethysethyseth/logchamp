import { useEffect, useLayoutEffect, useRef } from "react";
import { morph, morphLanded } from "./morph.js";

/**
 * A lift that grows out of its row, at the top, with its gear standing in the
 * room, and goes back into it: Back finds the list where it was. `wanted`: the
 * open one, from the address. `go(id | null)` changes the address.
 */
export function useOpenLift(wanted, go) {
  const host = useRef(null);
  const from = useRef(null);
  const was = useRef(wanted);
  useLayoutEffect(() => {
    if (was.current === wanted) return;
    const id = was.current;
    was.current = wanted;
    const top = wanted ? 0 : (from.current?.y ?? 0);
    const place = () => window.scrollTo({ top, behavior: "instant" });
    place();
    window.setTimeout(place, 12); // the stage changes height with the page, and the browser scrolls along with it
    morphLanded(
      wanted
        ? null
        : from.current?.row?.isConnected
          ? from.current.row
          : host.current?.querySelector(`[data-lift="${CSS.escape(String(id))}"]`)
    );
  }, [wanted]);

  /* Sent here from another tab for one lift: come up to where its gear stands. */
  const sent = useRef(Boolean(wanted));
  useEffect(() => {
    if (!sent.current) return undefined;
    const t = window.setTimeout(() => {
      sent.current = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 420);
    return () => window.clearTimeout(t);
  }, []);

  const open = (id, row) => {
    from.current = { y: window.scrollY, row };
    morph(row, () => go(id));
  };
  const close = () => morph(null, () => go(null), true);
  return { host, open, close };
}
