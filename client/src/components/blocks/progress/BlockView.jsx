import "../../../styles/analytics-blocks.css";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { blockOverall, lastYou, peakAhead } from "../../../lib/blockOverall.js";
import { setText } from "../../../lib/blockFormat.js";
import { paceWords, pctText, topOf } from "../../../lib/blockPace.js";
import { liftsToShow, overallPace, signedPct } from "../../../lib/blockView.js";
import { LiftGroup } from "../../lifts/LiftGroup.jsx";
import { Reveal } from "../../motion/Reveal.jsx";
import { PlanGraph, PlanKey } from "./PlanGraph.jsx";
import { Pace } from "./Pace.jsx";

const up = (v) => `${v < 0 ? "down" : "up"} ${Math.abs(Math.round(v))}%`;
const bestOf = (rows) => {
  const best = rows.filter((r) => r.you != null).reduce((a, r) => (r.you > a.you ? r : a));
  return `All your lifts together: ${up(best.you)} on week 1 at the top, in week ${best.week}.`;
};
const sayOf = (rows, now, peak, ended) =>
  !now ? "Log a day and your line starts here." : ended ? bestOf(rows) : `All your lifts together: ${up(now.you)} on week 1${now.partial ? " so far" : ""}${peak ? `, heading for about ${Math.round(peak.ahead)}% in week ${peak.week}` : ""}.`;

const rowOf = (lift) => {
  const top = topOf(lift);
  const pts = (get) => (lift.weeks ?? []).flatMap((w) => (get(w) == null ? [] : [{ x: w.week, y: get(w) }]));
  return {
    id: lift.key,
    name: lift.name,
    weight: top?.weight,
    sub: top ? setText(top) : "not logged yet",
    line: pts((w) => w.actualValue),
    plan: pts((w) => w.plannedValue),
    num: <Pace lift={lift} />,
  };
};

/** How the block is going: all of it as one graph, then every lift the same way. */
export function BlockView({ summary, runs, onRun, onOpen }) {
  const [choosing, setChoosing] = useState(false);
  const { run } = summary;
  const rows = useMemo(() => blockOverall(summary), [summary]);
  const pace = overallPace(summary.lifts);
  const peak = rows && !run.endedAt ? peakAhead(rows) : null;
  const now = rows ? lastYou(rows) : null;
  const lifts = liftsToShow(summary.lifts, summary.onPlan?.fidelity);
  const by = (status) => lifts.filter((l) => l.status === status).sort((a, b) => Math.abs(b.pace) - Math.abs(a.pace)).map(rowOf);
  const others = runs.filter((r) => r.id !== run.id);
  return (
    <div className="bv">
      <button type="button" className="bv-name" aria-expanded={choosing} disabled={!others.length} onClick={() => setChoosing((c) => !c)}>
        {run.name}
        <span>{run.endedAt ? "ended" : `week ${run.currentWeek} of ${run.weeksTotal}`}</span>
        {others.length ? <i className="wk-chev" aria-hidden="true" /> : null}
      </button>
      <Reveal open={choosing}>
        <div className="bv-runs">
          {others.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setChoosing(false);
                onRun(r.id);
              }}
            >
              Show {r.name}
            </button>
          ))}
        </div>
      </Reveal>
      {rows ? (
        <button type="button" className="bv-all" data-lift="all" onClick={(e) => onOpen("all", e.currentTarget)}>
          <span className="bv-all__head">
            <b data-vt="name">Whole block</b>
            <b className={`bv-all__pct${pace?.pct > 2 ? " is-up" : ""}`} data-vt="top">{paceWords(pace)}</b>
            <span>{pace ? `${signedPct(pace.pct)} against the plan` : ""}</span>
          </span>
          <span className="bv-all__graph" data-vt="graph">
            <PlanGraph rows={rows} fmt={pctText} height={138} days={summary.days} label={`Whole block by week. ${now ? `You are ${pctText(now.you)} on week 1` : "Nothing logged yet"}.`} draw />
          </span>
          <PlanKey called={false} />
          <span className="bv-all__say">
            {sayOf(rows, now, peak, Boolean(run.endedAt))}
          </span>
        </button>
      ) : (
        <p className="muted">This block has no planned weights, so there is no plan to hold it against. Your lifts are below.</p>
      )}
      <LiftGroup title="Ahead" rows={by("ahead")} onOpen={onOpen} />
      <LiftGroup title="On plan" rows={by("on")} onOpen={onOpen} />
      <LiftGroup title="Behind" rows={by("behind")} onOpen={onOpen} />
      <LiftGroup title="No planned weight" rows={lifts.filter((l) => !l.status).map(rowOf)} first={3} onOpen={onOpen} />
    </div>
  );
}
