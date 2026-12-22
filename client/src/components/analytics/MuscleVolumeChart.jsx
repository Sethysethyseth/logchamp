import { useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { readArenaPick, setArenaPick, subscribeArenaPick } from "../../lib/arenaPick.js";
import { niceScale } from "../../lib/chartScale.js";
import { muscleWeeks, trainedAgo } from "../../lib/muscleWeeks.js";
import "../../styles/analytics-muscles.css";

/**
 * Horizontal bar chart: weekly volume per muscle. Emphasis form - the
 * effective-sets bar is a neutral context mark; the stimulating-sets bar
 * (the headline metric) wears the palette accent. Every bar carries a
 * direct value label, and the table view twin holds every number, so the
 * chart never gates a value behind color or hover. A row opens its muscle
 * week by week; which one is open is the arena's muscle pick.
 */

function fmt1(n) {
  return Number(n).toFixed(1);
}

/** One decimal, dropped when zero: the panel's columns are narrow. */
function fmtShort(n) {
  return fmt1(n).replace(/\.0$/, "");
}

/** Axis labels for the five ticks at 0, 1/4, 1/2, 3/4, max. Precision follows
    the step, then bumps until no two ticks share a label. */
function muscleAxisLabels(max) {
  const values = [0, 1, 2, 3, 4].map((i) => (Number(max) * i) / 4);
  const step = Math.abs(Number(max)) / 4;
  let decimals = 0;
  if (step > 0 && step < 1) {
    decimals = Math.min(6, Math.ceil(-Math.log10(step) - 1e-12));
  }
  const format = (value, places) => {
    const text = Number(value).toFixed(places);
    return text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  };
  let labels = values.map((value) => format(value, decimals));
  while (new Set(labels).size < labels.length && decimals < 6) {
    decimals += 1;
    labels = values.map((value) => format(value, decimals));
  }
  return labels;
}

function MusclePanel({ id, muscle }) {
  const { title, columns } = muscleWeeks(muscle.series);
  const ago = trainedAgo(muscle.daysSinceLast);
  const hasEffort = columns.some((c) => c.stimulating !== null);
  return (
    <div id={id} className="mv-panel">
      <div className="mv-panel__head">
        <span>{title}</span>
        {ago ? <span>{ago}</span> : null}
      </div>
      <ol className={`mv-cols${columns.length > 8 ? " mv-cols--dense" : ""}`}>
        {columns.map((c) => {
          const showStim = hasEffort && c.stimulating !== null;
          return (
            <li key={c.key} className="mv-col">
              <span className="visually-hidden">
                {`${c.label}: ${fmtShort(c.effective)} effective`}
                {showStim ? `, ${fmtShort(c.stimulating)} stimulating` : ""}
              </span>
              <span
                className={`mv-col__value${showStim ? " mv-col__value--stim" : ""}`}
                aria-hidden="true"
              >
                {fmtShort(showStim ? c.stimulating : c.effective)}
              </span>
              <span className="mv-col__plot" aria-hidden="true">
                <span
                  className="mv-col__bar mv-col__bar--effective"
                  style={{ height: `${c.effectiveFrac * 100}%` }}
                />
                {c.stimulatingFrac !== null ? (
                  <span
                    className="mv-col__bar mv-col__bar--stimulating"
                    style={{ height: `${c.stimulatingFrac * 100}%` }}
                  />
                ) : null}
              </span>
              <span className="mv-col__date" aria-hidden="true">
                {c.showLabel ? c.label : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function MuscleVolumeChart({ perMuscle }) {
  const rows = [...perMuscle].sort((a, b) => b.effectiveSets - a.effectiveSets);
  const { max } = niceScale(Math.max(...rows.map((m) => m.effectiveSets)));
  const anyLocked = rows.some((m) => m.stimulatingSets === null);

  const axisLabels = muscleAxisLabels(max);

  const picked = useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick).muscle;
  const panelId = useId();

  /* Closing a panel higher up would pull the tapped row out from under the
     finger: note where it was, and scroll by however far it moved. */
  const tapped = useRef(null);
  useLayoutEffect(() => {
    const from = tapped.current;
    tapped.current = null;
    if (!from) return;
    const moved = from.node.getBoundingClientRect().top - from.top;
    if (moved) window.scrollBy({ top: moved, behavior: "instant" });
  }, [picked]);

  function onTap(node, muscle) {
    tapped.current = { node, top: node.getBoundingClientRect().top };
    setArenaPick({ muscle: muscle === picked ? null : muscle });
  }

  return (
    <div className="mv-chart stack">
      <div className="chart-legend" aria-hidden="true">
        <span className="legend-key">
          <i className="legend-swatch legend-swatch--context" />
          Effective sets/wk
        </span>
        <span className="legend-key">
          <i className="legend-swatch legend-swatch--accent" />
          Stimulating (effort-weighted)
        </span>
      </div>
      <div className="mv-rows" style={{ "--mv-ticks": 4 }}>
        {rows.map((m, i) => {
          const effFrac = Math.min(m.effectiveSets / max, 1);
          const stimFrac =
            m.stimulatingSets === null ? null : Math.min(m.stimulatingSets / max, 1);
          const tip =
            m.stimulatingSets === null
              ? `${m.muscle}: ${fmt1(m.effectiveSets)} effective sets/wk · log RIR or RPE for stimulating`
              : `${m.muscle}: ${fmt1(m.effectiveSets)} effective · ${fmt1(m.stimulatingSets)} stimulating sets/wk`;
          const open = m.muscle === picked;
          /* --row staggers the bar charge top-to-bottom (analytics-motion.css). */
          return (
            <div key={m.muscle}>
              <button
                type="button"
                className="mv-row chart-tip-host"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                aria-label={tip}
                data-tip={tip}
                style={{ "--row": i }}
                onClick={(e) => onTap(e.currentTarget, m.muscle)}
              >
                <span className="mv-head">
                  <span className="mv-name">{m.muscle}</span>
                  <span className="mv-val">
                    {fmt1(m.effectiveSets)}
                    {m.stimulatingSets !== null ? (
                      <span className="mv-val__stim">{fmt1(m.stimulatingSets)}</span>
                    ) : null}
                  </span>
                </span>
                <span className="mv-track">
                  <span
                    className="mv-bar mv-bar--effective"
                    style={{ width: `${effFrac * 100}%` }}
                  />
                  {stimFrac !== null ? (
                    <span
                      className="mv-bar mv-bar--stimulating"
                      style={{ width: `${stimFrac * 100}%` }}
                    />
                  ) : null}
                </span>
              </button>
              {open ? <MusclePanel id={panelId} muscle={m} /> : null}
            </div>
          );
        })}
      </div>
      <div className="mv-axis" aria-hidden="true">
        <div className="mv-axis__ticks">
          {axisLabels.map((label, i) => (
            <span key={i} className="mv-axis__tick" style={{ left: `${i * 25}%` }}>
              {label}
            </span>
          ))}
        </div>
      </div>
      {anyLocked ? (
        <p className="muted small analytics-chart-note">
          Muscles without RIR or RPE logged show effective sets only.
        </p>
      ) : null}
    </div>
  );
}
