import { useLayoutEffect, useRef } from "react";
import "./glance.css";
import { useArenaView } from "../../lib/arenaPref.js";
import { paintGlance, releaseGlancePage } from "../../lib/glance.js";
import { usePhone } from "../../lib/usePhone.js";
import { useSkeletonWords } from "../../lib/useSkeletonWords.js";
import { Barbell } from "../LoadingState.jsx";

/** The glance's shape while its tab loads. */
export function GlanceSkeleton() {
  const words = useSkeletonWords();
  return (
    <>
      <div className={`glance__line${words ? " glance__wait" : " skeleton__block"}`} role="status" aria-label={words || "Loading"}>
        {words ? (
          <>
            <Barbell plates={2} inline />
            <span>{words}</span>
          </>
        ) : null}
      </div>
      <div className="glance__box skeleton__block" />
      <div className="glance__line skeleton__block" />
    </>
  );
}

/**
 * A tab's page with its glance (lib/glance.js): what shows under the open
 * arena on a phone, and gives way to the page as you pull it up.
 * `elsewhere`: on a view the tab does not open on, so no picture is kept of it
 * (lib/tabPictures.js). Classic, desktop, and a page with no `glance` are the plain page.
 */
export function GlancePage({ glance, loading = false, elsewhere = false, className, pageRef, label, children }) {
  const arena = useArenaView();
  const phone = usePhone();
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
