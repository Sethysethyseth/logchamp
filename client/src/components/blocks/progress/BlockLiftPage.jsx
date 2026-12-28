import { useEffect, useMemo, useState } from "react";
import { publishArenaFacts } from "../../../lib/arenaFacts.js";
import { liftNumber, plainSet, setText } from "../../../lib/blockFormat.js";
import { lastYou, liftPoints, peakAhead } from "../../../lib/blockOverall.js";
import { topOf } from "../../../lib/blockPace.js";
import { buildExecutionVerdict, formatPlanActual } from "../../../lib/executionVerdict.js";
import { boardName, gearFor } from "../../../lib/liftGear.js";
import { formatWeight, plainWeight } from "../../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../../lib/weightUnitPref.js";
import { ChartTableToggle } from "../../analytics/ChartTableToggle.jsx";
import { LiftFrame } from "../../lifts/LiftFrame.jsx";
import { Said } from "../../lifts/Said.jsx";
import { PlanGraph, PlanKey } from "./PlanGraph.jsx";
import { SidesChart } from "./SidesChart.jsx";
import { Stairs } from "./Stairs.jsx";
import { Pace } from "./Pace.jsx";

const isShort = () => window.innerHeight < 720;
const over = (r) => {
  const d = r?.top && r.plannedTop ? Number(r.top.weight) - Number(r.plannedTop.weight) : 0;
  return d ? `${formatWeight(Math.abs(d))} ${d > 0 ? "over plan" : "under plan"}` : r?.top && r.plannedTop ? "right on plan" : null;
};

const share = (v) => (v == null ? null : `${Math.round(v * 100)}%`);

/** The average workout: what the plan asked for and what you did. */
function Average({ execution }) {
  const { loadAdherence: load, volumeAdherence: volume, effortDrift } = execution;
  const verdict = buildExecutionVerdict({ loadAdherence: load, volumeAdherence: volume, effortDrift });
  const bits = [load != null && `weight ${share(load)}`, volume != null && `sets ${share(volume)}`].filter(Boolean);
  return (
    <p className="bv-average">
      <b>Average workout</b>
      <span>{formatPlanActual(execution.planned, execution.actual, loadWeightUnit())}</span>
      <span className="muted">{[verdict[0].toUpperCase() + verdict.slice(1), ...bits].join(", ")}</span>
    </p>
  );
}

/** One lift inside the block. Tap a week in any of its three pictures and that week's set is on the bar. */
export function BlockLiftPage({ lift, onBack }) {
  const top = topOf(lift);
  const rows = useMemo(() => liftPoints(lift), [lift]);
  const last = lastYou(rows);
  const coming = rows.filter((r) => r.ahead != null);
  const [at, setAt] = useState(null);
  const shown = at ?? last?.week ?? rows[0]?.week;
  const r = rows.find((w) => w.week === shown);
  const num = liftNumber(lift.metric);
  const peak = peakAhead(rows);
  const on = r?.top ?? r?.plannedTop ?? top;
  /* A stack shows what is new since the first week. */
  const from = rows.find((w) => w.top)?.top.weight ?? null;
  useEffect(() => {
    publishArenaFacts({
      rack: on
        ? {
            key: `block ${lift.key} ${on.weight}`,
            lines: [boardName(lift.name), `${plainWeight(on.weight)}${on.reps != null ? ` X ${Math.round(on.reps)}` : ""}`],
            gear: gearFor(lift.name),
            weight: Number(on.weight),
            from: Number(from) || null,
            name: lift.name,
          }
        : null,
    });
  }, [lift, on, from]);
  const axis = (v) => num(v).replace(/^~/, "").replace(/ (lbs|kg)$/, "");
  const it = lift.metric === "e1rm" ? "1RM" : "top set";
  const easy = coming.find((w, i) => w.plan < (i ? coming[i - 1] : last)?.plan * 0.9);
  const [sides, setSides] = useState(false);
  /* Grown out of its row, the graph is already drawn. */
  const [grown, setGrown] = useState(() => document.documentElement.dataset.morph != null);
  const which = lift.perSide ? (
    <div className="lp__which">
      <ChartTableToggle
        value={sides ? "sides" : "plan"}
        onChange={(v) => {
          setGrown(false);
          setSides(v === "sides");
        }}
        cardName={lift.name}
        options={[
          { value: "plan", label: "Against the plan" },
          { value: "sides", label: "Left and right" },
        ]}
      />
    </div>
  ) : null;
  const tabs = [
    {
      id: "graph",
      label: "Graph",
      body: sides ? (
        <>
          <SidesChart lift={lift} />
          {which}
        </>
      ) : (
        <>
          <Said
            week={`Week ${r?.week}`}
            bits={[
              ["you", r?.top ? setText(r.top) : null],
              ["plan", r?.plannedTop ? setText(r.plannedTop) : null],
              ["our guess", r?.ahead != null ? `${it} ${axis(r.low)} to ${axis(r.high)}` : null],
            ]}
          />
          <div className={`lp__graph${grown ? " is-grown" : ""}`} data-vt="graph">
            <PlanGraph draw={!grown} rows={rows} fmt={axis} height={isShort() ? 104 : 146} at={shown} onPick={setAt} label={`${lift.name}, ${lift.metric === "e1rm" ? "estimated 1RM" : "top set"} by week`} />
          </div>
          <PlanKey how />
          {which}
        </>
      ),
    },
    coming.length && last
      ? {
          id: "next",
          label: "What's next",
          body: (
            <>
              <p className="bv-road">
                {it} <b>{axis(last.you)}</b>
                <i aria-hidden="true" />
                <b className="is-goal">~{axis(peak.ahead)}</b> in week {peak.week}
              </p>
              <PlanGraph
                rows={[last, ...coming]}
                fmt={axis}
                height={isShort() ? 84 : 132}
                at={shown}
                onPick={setAt}
                label={`Where ${lift.name} is heading`}
                foot={(w) => (w === last ? "you did" : w === easy ? "easy week" : "go for")}
                sets={(w) => (w.top ?? w.plannedTop ? plainSet(w.top ?? w.plannedTop) : null)}
              />
            </>
          ),
        }
      : null,
    {
      id: "weeks",
      label: "Each week",
      body: (
        <>
          <Said
            week={`Week ${r?.week}`}
            bits={[
              [r?.top ? "you" : "go for", on && r ? setText(r.top ?? r.plannedTop ?? on) : null],
              ["", over(r)],
            ]}
          />
          <Stairs rows={rows} at={shown} onPick={setAt} height={isShort() ? 108 : 172} />
          {lift.execution ? <Average execution={lift.execution} /> : null}
        </>
      ),
    },
  ].filter(Boolean);
  return (
    <LiftFrame
      name={lift.name}
      onBack={onBack}
      big={top ? setText(top) : "Not logged yet"}
      gain={<Pace lift={lift} />}
      note={{ ahead: "ahead of plan", on: "on plan", behind: "behind plan" }[lift.status] ?? "top set"}
      tabs={tabs}
      onTab={(id) => {
        setGrown(false);
        /* The bar gets what is next on What's next, and your last set again after it. */
        if (id === "next") setAt(coming.some((w) => w.week === at) ? at : coming[0].week);
        else if (coming.some((w) => w.week === at)) setAt(null);
      }}
    />
  );
}
