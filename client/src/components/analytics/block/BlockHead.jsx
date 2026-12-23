import { useState } from "react";
import { runLine } from "../../../lib/blockView.js";
import { shortDate } from "./format.js";

const TABS = [
  { value: "lifts", label: "Lifts" },
  { value: "days", label: "Days" },
];

/**
 * The top sheet: which block, how far in, and its two pages, Lifts and Days.
 * Every run is in the list behind "Switch block", names in full.
 */
export function BlockHead({ summary, runs, onSelectRun, tab, onTab }) {
  const [open, setOpen] = useState(false);
  const { run, progress } = summary;
  const active = !run.endedAt;

  return (
    <section className="card ba-sheet ba-head">
      <div className="ba-head__top">
        <p className="ba-eyebrow">{active ? "Running block" : `Block, ended ${shortDate(run.endedAt)}`}</p>
        {runs.length > 1 ? (
          <button
            type="button"
            className="btn btn-secondary ba-head__switch"
            aria-expanded={open}
            aria-controls="ba-runs"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close" : "Switch block"}
          </button>
        ) : null}
      </div>
      <h2 className="ba-head__name">
        <span data-f="block">{run.name || `Block ${run.id}`}</span>
      </h2>

      {open ? (
        <ul id="ba-runs" className="ba-runs">
          {runs.map((r) => {
            const here = String(r.id) === String(run.id);
            return (
              <li key={r.id}>
                <button
                  type="button"
                  className={`ba-run${here ? " is-here" : ""}`}
                  aria-current={here ? "true" : undefined}
                  onClick={() => {
                    setOpen(false);
                    if (!here) onSelectRun(r.id);
                  }}
                >
                  <span className="ba-run__name">{r.name || `Block ${r.id}`}</span>
                  <span className="ba-run__line">{runLine(r, shortDate)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <p className="ba-head__where">
        <span className="ba-head__week">
          Week {run.currentWeek}
          <span className="ba-head__of"> of {run.weeksTotal}</span>
        </span>
        <span className="ba-head__days">
          {progress.daysDone} of {progress.daysTotal} days done
        </span>
      </p>

      <div className="ba-tabs" role="group" aria-label="Block pages">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            className={`ba-tab${tab === t.value ? " is-active" : ""}`}
            aria-pressed={tab === t.value}
            onClick={() => onTab(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </section>
  );
}
