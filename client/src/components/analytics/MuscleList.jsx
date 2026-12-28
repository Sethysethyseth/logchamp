import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import "../../styles/analytics-muscles.css";
import { readArenaPick, setArenaPick, subscribeArenaPick } from "../../lib/arenaPick.js";
import { niceScale } from "../../lib/chartScale.js";
import { Fold } from "../lifts/Fold.jsx";
import { Cascade } from "../motion/Cascade.jsx";
import { Reveal } from "../motion/Reveal.jsx";
import {
  BalanceSection,
  DataQualitySection,
  HOW_EFFECTIVE_SETS,
  HOW_STIMULATING_SETS,
  MuscleWeeksSection,
} from "./AnalyticsSections.jsx";
import { HowCalculatedButton } from "./HowCalculatedButton.jsx";
import { MusclePanel } from "./MusclePanel.jsx";

const FIRST = 6;
const WAIT_DAYS = 7;
const SETTLE_MS = 420; // a row opening or closing (Reveal)
const lean = (n) => {
  if (n == null) return "not enough yet";
  return n > 1.25 ? "more push than pull" : n < 0.8 ? "more pull than push" : "push and pull even";
};
const fmt = (n) => Number(n).toFixed(1);

/* A row closing higher up would pull the tapped one out from under the finger:
   while they move, the page scrolls by however far it went. */
function useKeepUnderFinger() {
  const raf = useRef(0);
  const stop = useCallback(() => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("wheel", stop, { passive: true });
    return () => {
      stop();
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("wheel", stop);
    };
  }, [stop]);
  return (node) => {
    stop();
    const top = node.getBoundingClientRect().top;
    const until = performance.now() + SETTLE_MS;
    const hold = () => {
      if (!node.isConnected) return;
      const moved = node.getBoundingClientRect().top - top;
      if (Math.abs(moved) >= 1) window.scrollBy({ top: moved, behavior: "instant" });
      if (performance.now() < until) raf.current = requestAnimationFrame(hold);
    };
    raf.current = requestAnimationFrame(hold);
  };
}

/** Sets a week, most first. The bar is every set, the bright one the hard ones. A tap opens its weeks and lights it in the mirror. */
export function MuscleList({ summary, rows, wanted }) {
  const picked = useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick).muscle;
  const [all, setAll] = useState(false);
  const host = useRef(null);
  const keep = useKeepUnderFinger();
  const sorted = [...rows].sort((a, b) => b.effectiveSets - a.effectiveSets);
  const { max } = niceScale(Math.max(...sorted.map((m) => m.effectiveSets)));
  const at = sorted.findIndex((m) => m.muscle === (picked ?? wanted));
  const shown = all || at >= FIRST ? sorted : sorted.slice(0, FIRST);

  useEffect(() => {
    if (!wanted) return undefined;
    setArenaPick({ muscle: wanted });
    const t = window.setTimeout(() => {
      const row = host.current?.querySelector('[aria-expanded="true"]');
      if (!row) return;
      window.scrollTo({ top: window.scrollY + row.getBoundingClientRect().top - window.innerHeight * 0.4, behavior: "smooth" });
      row.parentElement.classList.add("is-landed");
    }, 700);
    return () => window.clearTimeout(t);
  }, [wanted]);

  return (
    <Cascade>
      <section className="li-group ml mv-chart">
        <h2>
          Sets a week <HowCalculatedButton title="Sets a week" copy={HOW_EFFECTIVE_SETS} />
        </h2>
        <p className="ml-key">
          <span>
            <i className="legend-swatch legend-swatch--context" aria-hidden="true" />
            All sets
          </span>
          <span>
            <i className="legend-swatch legend-swatch--accent" aria-hidden="true" />
            Hard sets <HowCalculatedButton title="Hard sets" copy={HOW_STIMULATING_SETS} />
          </span>
        </p>
        <ul ref={host}>
          {shown.map((m, i) => {
            const open = m.muscle === picked;
            const wait = Math.round(m.daysSinceLast ?? 0);
            const hard = m.stimulatingSets;
            return (
              <li key={m.muscle} style={{ "--row": i }}>
                <button
                  type="button"
                  className="ml-row"
                  aria-expanded={open}
                  onClick={(e) => {
                    keep(e.currentTarget);
                    setArenaPick({ muscle: open ? null : m.muscle });
                  }}
                >
                  <span className="ml-row__name">{m.muscle}</span>
                  {wait >= WAIT_DAYS ? <span className="ml-row__wait">{wait} days off</span> : null}
                  <span className="ml-row__num">
                    <b>{fmt(m.effectiveSets)}</b>
                    {hard != null ? (
                      <em>
                        {fmt(hard)}
                        <span className="visually-hidden"> hard</span>
                      </em>
                    ) : null}
                  </span>
                  <span className="mv-track">
                    <span className="mv-bar mv-bar--effective" style={{ width: `${Math.min(m.effectiveSets / max, 1) * 100}%` }} />
                    {hard != null ? (
                      <span className="mv-bar mv-bar--stimulating" style={{ width: `${Math.min(hard / max, 1) * 100}%` }} />
                    ) : null}
                  </span>
                </button>
                <Reveal open={open}>
                  <MusclePanel muscle={m} />
                </Reveal>
              </li>
            );
          })}
        </ul>
        {shown.length < sorted.length ? (
          <button type="button" className="li-more" onClick={() => setAll(true)}>
            {sorted.length - shown.length} more
          </button>
        ) : null}
        {sorted.some((m) => m.stimulatingSets === null) ? (
          <p className="muted small">Log how hard a set was (RIR or RPE) and its muscles get the bright bar.</p>
        ) : null}
      </section>
      <div className="lp__folds">
        {summary.balance ? (
          <Fold title="Balance" value={lean(summary.balance.pushPull)}>
            <BalanceSection balance={summary.balance} />
          </Fold>
        ) : null}
        <Fold title="Week by week" value="">
          <MuscleWeeksSection
            perMuscle={summary.perMuscle}
            granularity={summary.meta?.seriesGranularity}
            effortCoverage={summary.meta?.effortCoverage}
          />
        </Fold>
        {summary.meta ? (
          <Fold
            title="Effort logged"
            value={summary.meta.effortCoverage != null ? `${Math.round(summary.meta.effortCoverage * 100)}% of sets` : ""}
          >
            <DataQualitySection meta={summary.meta} />
          </Fold>
        ) : null}
      </div>
    </Cascade>
  );
}
