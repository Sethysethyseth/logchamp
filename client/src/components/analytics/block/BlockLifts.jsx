import { useState } from "react";
import { STATUS_LABEL, hasGraph, liftLine, liftsToShow, signedPct } from "../../../lib/blockView.js";
import { buildExecutionVerdict, formatPlanActual } from "../../../lib/executionVerdict.js";
import { loadWeightUnit } from "../../../lib/weightUnitPref.js";
import { HowCalculatedButton } from "../HowCalculatedButton.jsx";
import { ChartTableToggle } from "../ChartTableToggle.jsx";
import { BlockForecastChart, BlockForecastTable } from "./BlockForecastChart.jsx";
import { liftNumber } from "./format.js";

const HOW_FORECAST =
  "The forecast takes your plan for the weeks ahead and moves it by how far above or below plan you have been lifting. With no planned weights it follows your own trend. The shaded range widens the further ahead it looks and the more your weeks vary. It is an estimate, not a promise.";

const ARROW = { ahead: "▲", on: "●", behind: "▼" };

const PLAIN_VIEWS = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
];
const SIDE_VIEWS = [
  { value: "chart", label: "Chart" },
  { value: "sides", label: "L / R" },
  { value: "table", label: "Table" },
];

const pct = (v) => (v == null ? null : `${Math.round(v * 100)}%`);

/** The average workout: what the plan asked for and what you did. */
function LiftExecution({ execution }) {
  const { loadAdherence: load, volumeAdherence: volume, effortDrift } = execution;
  const verdict = buildExecutionVerdict({ loadAdherence: load, volumeAdherence: volume, effortDrift });
  const bits = [load != null && `Load ${pct(load)}`, volume != null && `Sets ${pct(volume)}`].filter(Boolean);
  return (
    <div className="ba-lift__exec">
      <span className="ba-eyebrow">Average workout</span>
      <p>{formatPlanActual(execution.planned, execution.actual, loadWeightUnit())}</p>
      <p className="muted small">
        {[verdict && verdict[0].toUpperCase() + verdict.slice(1), ...bits].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}

function LiftPanel({ lift }) {
  return (
    <div className="ba-lift__panel">
      {hasGraph(lift) ? <LiftGraph lift={lift} /> : null}
      {lift.execution ? <LiftExecution execution={lift.execution} /> : null}
    </div>
  );
}

function LiftGraph({ lift }) {
  const [view, setView] = useState("chart");
  const num = liftNumber(lift.metric);
  const { accuracy, forecast } = lift;
  const peak = forecast?.peak;
  const what = lift.metric === "e1rm" ? "Estimated 1RM" : "Top set";
  return (
    <>
      <div className="ba-lift__tools">
        <span className="ba-eyebrow">{view === "sides" ? "Top set" : what} by week</span>
        <ChartTableToggle
          value={view}
          onChange={setView}
          cardName={lift.name}
          options={lift.perSide ? SIDE_VIEWS : PLAIN_VIEWS}
        />
      </div>
      {view === "table" ? <BlockForecastTable lift={lift} /> : <BlockForecastChart lift={lift} mode={view} />}
      {peak && view === "chart" ? (
        <p className="ba-lift__say">
          Likely {num(peak.low)} to {num(peak.high)} in week {peak.week}
          {peak.planned != null ? `, planned ${num(peak.planned)}` : ""}.
          {accuracy ? ` ${accuracy.inRange} of ${accuracy.calls} past calls landed in range.` : ""}
        </p>
      ) : null}
    </>
  );
}

/**
 * Every lift in the block, one open at a time. The row says where the lift
 * stands against the plan and where it is heading; opening it shows the graph
 * and puts its gear on the arena platform (`onOpen`).
 */
export function BlockLifts({ lifts, execution, onOpen }) {
  const rows = liftsToShow(lifts, execution);
  const [open, setOpen] = useState(() => (rows.find((l) => l.forecast) ?? rows[0])?.key ?? null);
  if (rows.length === 0) return null;

  function toggle(key) {
    const next = open === key ? null : key;
    setOpen(next);
    onOpen(next);
  }

  return (
    <section className="card ba-sheet ba-lifts">
      <h2 className="ba-title">
        Lifts against the plan <HowCalculatedButton title="Block forecast" copy={HOW_FORECAST} />
      </h2>
      <ul className="ba-lifts__list">
        {rows.map((lift, i) => {
          const isOpen = open === lift.key;
          const id = `ba-lift-${i}`;
          return (
            <li key={lift.key} className={`ba-lift${isOpen ? " is-open" : ""}`} style={{ "--row": i }}>
              <button
                type="button"
                className="ba-lift__row"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => toggle(lift.key)}
              >
                <span className="ba-lift__copy">
                  <span className="ba-lift__name">{lift.name}</span>
                  <span className="ba-lift__line">{liftLine(lift, liftNumber(lift.metric))}</span>
                </span>
                {lift.status ? (
                  <span className={`ba-lift__pace ba-tone--${lift.status}`}>
                    <span className="ba-lift__pct">
                      <span aria-hidden="true">{ARROW[lift.status]} </span>
                      {signedPct(lift.pace)}
                    </span>
                    <span className="ba-lift__status">{STATUS_LABEL[lift.status]}</span>
                  </span>
                ) : null}
              </button>
              <div id={id} hidden={!isOpen}>
                {isOpen ? <LiftPanel lift={lift} /> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
