import { useEffect, useMemo, useState } from "react";
import { publishArenaFacts } from "../../../lib/arenaFacts.js";
import { blockStand } from "../../../lib/arenaPlatform.js";
import { shortDate } from "../../../lib/blockFormat.js";
import { blockOverall } from "../../../lib/blockOverall.js";
import { paceWords, pctText } from "../../../lib/blockPace.js";
import { DAY_STATUS, finishLine, overallPace, setsDonePct, signedPct } from "../../../lib/blockView.js";
import { LiftFrame } from "../../lifts/LiftFrame.jsx";
import { Said } from "../../lifts/Said.jsx";
import { CountUp } from "../../motion/CountUp.jsx";
import { PlanGraph, PlanKey } from "./PlanGraph.jsx";

const isShort = () => window.innerHeight < 720;

/** The whole block, open: a stack of plates a week on the mat, and the week you tap on the board. */
export function WholeBlockPage({ summary, onBack }) {
  const { run, days, outlook, progress } = summary;
  const rows = useMemo(() => blockOverall(summary) ?? [], [summary]);
  const [at, setAt] = useState(run.endedAt ? run.weeksTotal : run.currentWeek);
  /* Grown out of its box, the graph is already drawn. */
  const [grown, setGrown] = useState(() => document.documentElement.dataset.morph != null);
  const r = rows.find((w) => w.week === at) ?? rows[0];
  const pace = overallPace(summary.lifts);
  const sets = setsDonePct(days);
  const calls = outlook?.accuracy;
  const finish = run.endedAt ? null : finishLine(outlook?.finish, shortDate);
  useEffect(() => {
    if (r) publishArenaFacts({ rack: { ...blockStand(summary), lines: [`WEEK ${r.week}`, r.loggedSets ? `${r.loggedSets} OF ${r.plannedSets}` : `${r.plannedSets} SETS`] } });
  }, [summary, r]);
  if (!r) return null;
  const tabs = [
    {
      id: "graph",
      label: "Graph",
      body: (
        <>
          <Said
            week={`Week ${r.week}`}
            bits={[
              ["you", r.you == null ? null : `${pctText(r.you)}${r.partial ? (isShort() ? " so far" : ` so far, ${r.partial}`) : ""}`],
              ["plan", r.plan == null ? null : pctText(r.plan)],
              ["our guess", r.ahead != null ? `${pctText(r.low)} to ${pctText(r.high)}` : null],
            ]}
          />
          <div className={`lp__graph${grown ? " is-grown" : ""}`} data-vt="graph">
            <PlanGraph draw={!grown} rows={rows} fmt={pctText} height={isShort() ? 92 : 128} days={days} at={at} onPick={setAt} label="Whole block by week" />
          </div>
          <PlanKey called={false} how />
        </>
      ),
    },
    {
      id: "days",
      label: "Days",
      body: (
        <>
          <div className="bv-weeks-pick" role="group" aria-label="Week">
            {rows.map((w) => (
              <button key={w.week} type="button" aria-pressed={w.week === at} onClick={() => setAt(w.week)}>
                W{w.week}
              </button>
            ))}
          </div>
          <ul className="bv-days">
            {days
              .filter((d) => d.week === at)
              .map((d) => (
                <li key={d.day} className={`is-${d.status}`}>
                  <i aria-hidden="true" />
                  <b>{d.name || `Day ${d.day}`}</b>
                  <span>
                    {d.status === "done" ? shortDate(d.performedAt) : DAY_STATUS[d.status]}, {d.loggedSets ? `${d.loggedSets} of ${d.plannedSets}` : d.plannedSets} sets
                  </span>
                </li>
              ))}
          </ul>
        </>
      ),
    },
    {
      id: "numbers",
      label: "Numbers",
      body: (
        <div className="bv-nums">
          <p><b><CountUp text={String(progress.daysDone)} /> of {progress.daysTotal}</b> days trained</p>
          <p><b>{sets == null ? "-" : <CountUp text={`${sets}%`} />}</b> of the sets on those days done</p>
          {calls ? <p><b><CountUp text={String(calls.inRange)} /> of {calls.calls}</b> of our guesses landed, off by {calls.meanErrorPct}%</p> : null}
          {finish ? <p>{finish}</p> : null}
        </div>
      ),
    },
  ];
  return (
    <LiftFrame
      name="Whole block"
      onBack={onBack}
      big={paceWords(pace)}
      gain={null}
      note={pace ? `${signedPct(pace.pct)} against the plan` : ""}
      tabs={tabs}
      onTab={() => setGrown(false)}
    />
  );
}
