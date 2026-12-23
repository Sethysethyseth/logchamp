import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import "./glance.css";
import { useArenaView } from "../../lib/arenaPref.js";
import { paintGlance, releaseGlancePage } from "../../lib/glance.js";

const PHONE = "(max-width: 719.98px) and (min-height: 520px)"; // not a phone on its side: no room under the arena
const subscribePhone = (onChange) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const isPhone = () => window.matchMedia(PHONE).matches;

/** The glance's shape while its tab loads. */
export function GlanceSkeleton() {
  return (
    <>
      <div className="glance__line skeleton__block" />
      <div className="glance__box skeleton__block" />
      <div className="glance__line skeleton__block" />
    </>
  );
}

/**
 * A tab's page with its glance (lib/glance.js): what shows under the open
 * arena on a phone, and turns into the page as you pull it up. In a glance,
 * `data-g="x"` travels to the page's `data-f="x"` and `data-x` fades out.
 * `elsewhere`: on a view the tab does not open on, so no picture is kept of it
 * (lib/tabPictures.js). Classic, desktop, and a page with no `glance` are the plain page.
 */
export function GlancePage({ glance, loading = false, elsewhere = false, className, pageRef, label, children }) {
  const arena = useArenaView();
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const on = arena && phone && (loading || Boolean(glance));
  const glanceRef = useRef(null);
  const ownRef = useRef(null);
  const ref = pageRef || ownRef;

  // Every render: React may have put new pieces in.
  useLayoutEffect(() => {
    if (on) paintGlance(glanceRef.current, true);
  });
  useLayoutEffect(() => {
    if (!on) return undefined;
    const page = ref.current;
    return () => releaseGlancePage(page);
  }, [on, ref]);

  return (
    <>
      {on ? (
        <div className="glance-anchor">
          <section ref={glanceRef} className="glance" data-glance="" aria-label={label}>
            {loading ? <GlanceSkeleton /> : glance}
          </section>
        </div>
      ) : null}
      <div ref={ref} className={className} data-tab-view={elsewhere ? "" : undefined}>
        {children}
      </div>
    </>
  );
}
