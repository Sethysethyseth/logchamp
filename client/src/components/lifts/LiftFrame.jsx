import { useRef, useState } from "react";
import { SlidingIndicator } from "../motion/SlidingIndicator.jsx";
import { useSlideIn } from "../motion/useSlideIn.js";

/**
 * One lift, on one screen: its gear on the platform above, its number, and one
 * panel that changes in place. `tabs`: [{ id, label, body }]; `onTab` hears the change.
 */
export function LiftFrame({ name, onBack, big, gain, note, tabs, first, onTab }) {
  const [tab, setTab] = useState(first ?? tabs[0].id);
  const host = useRef(null);
  const at = Math.max(0, tabs.findIndex((t) => t.id === tab));
  const panel = useSlideIn(at);
  return (
    <div className="lp">
      <i className="lp__pad" data-vt="gear" aria-hidden="true" />
      <div className="lp__head">
        <button type="button" className="lp__back" aria-label={`${name}. Back to all lifts`} onClick={onBack}>
          <i className="wk-chev" aria-hidden="true" />
          <h2 data-vt="name">{name}</h2>
        </button>
        <span className="lp__gain" data-vt="gain">{gain}</span>
        <span className="lp__top"><span className="lp__big" data-vt="top">{big}</span></span>
        <span className="lp__note">{note}</span>
      </div>
      <div ref={host} className="lp__tabs mx-slide-host" role="group" aria-label={name} style={{ "--n": tabs.length }}>
        <SlidingIndicator containerRef={host} activeKey={tab} />
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={t.id === tab}
            onClick={() => {
              setTab(t.id);
              onTab?.(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div ref={panel} className="lp__panel" key={tabs[at].id}>
        {tabs[at].body}
      </div>
    </div>
  );
}
