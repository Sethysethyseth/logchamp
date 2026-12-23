import { useSyncExternalStore } from "react";
import { pickedLift, readArenaPick, subscribeArenaPick } from "../../lib/arenaPick.js";
import { platformFor } from "../../lib/arenaPlatform.js";
import { overallPace, signedPct } from "../../lib/blockView.js";
import { pullUpPage } from "../../lib/glance.js";
import { liftGain } from "../../lib/liftGain.js";
import { gainBasis, GainNumber, SparklinePlot, topSetText } from "../analytics/StrengthTrendChart.jsx";

const setsOf = (m) => Number(m?.effectiveSets) || 0;
const sameName = (a, b) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase();

function Range({ lead, rest }) {
  return (
    <button type="button" className="glance__view" onClick={pullUpPage} data-x="">
      <b>{lead}</b> {rest}
      <i className="glance__chev" aria-hidden="true" />
    </button>
  );
}

/* The lift on the platform: its top set, what it gained, its line. */
function Lift({ ex }) {
  const gain = liftGain(ex);
  const series = Array.isArray(ex.topSetSeries) ? ex.topSetSeries : [];
  return (
    <button type="button" className="glance__box" onClick={pullUpPage}>
      <i className="glance__edge" data-x="" aria-hidden="true" />
      <span className="glance__name">
        <span data-g="lift">{ex.name}</span>
      </span>
      <span className="glance__split">
        <span className="glance__big" data-g="top">
          {topSetText({ ...ex, series })}
        </span>
        {gain ? (
          <span className="glance__gain" data-g="gain">
            <GainNumber gain={gain} />
          </span>
        ) : null}
      </span>
      <span className="glance__split glance__note">
        <span data-x="">top set</span>
        {gain ? <span data-g="basis">{gainBasis(gain, ex)}</span> : null}
      </span>
      {series.length > 1 ? (
        <span className="glance__spark" data-x="">
          <SparklinePlot series={series} compact inButton />
        </span>
      ) : null}
    </button>
  );
}

/* The figure on the platform: the muscles it is lit for. */
function Muscles({ rows, picked }) {
  const top = [...rows].sort((a, b) => setsOf(b) - setsOf(a));
  const most = setsOf(top[0]);
  const own = picked == null ? null : top.find((m) => sameName(m.muscle, picked));
  const shown = own ? [own, ...top.filter((m) => m !== own)] : top;
  return (
    <button type="button" className="glance__box" onClick={pullUpPage}>
      <i className="glance__edge" data-x="" aria-hidden="true" />
      <span className="glance__note" data-x="">
        Sets a week, most first
      </span>
      {shown.slice(0, 4).map((m, i) => (
        <span key={m.muscle} className="glance__muscle" data-x="" style={{ "--row": i }}>
          <span>{m.muscle}</span>
          <span className="glance__bar">
            <i style={{ width: `${(setsOf(m) / most) * 100}%` }} />
          </span>
          <b>{setsOf(m).toFixed(1)}</b>
        </span>
      ))}
    </button>
  );
}

function OnPlan({ pct }) {
  return (
    <button type="button" className="glance__box" onClick={pullUpPage}>
      <i className="glance__edge" data-x="" aria-hidden="true" />
      <span className="glance__name" data-x="">
        On plan
      </span>
      <span className="glance__big" data-x="">
        {pct}
      </span>
      <span className="glance__note" data-x="">
        of your planned lifts done as written
      </span>
    </button>
  );
}

/** Under the arena on Analytics: what is standing on the platform, in one box. */
export function AnalyticsGlance({ summary, view, scope, weeks }) {
  const pick = useSyncExternalStore(subscribeArenaPick, readArenaPick, readArenaPick);
  const muscles = (summary.perMuscle ?? []).filter((m) => setsOf(m) > 0);
  const lift = pickedLift(summary.perExercise, pick.lift);
  const plan = view === "execution" ? platformFor("execution", summary) : null;
  const sets = muscles.reduce((n, m) => n + setsOf(m), 0);

  let box = lift ? <Lift ex={lift} /> : <Muscles rows={muscles} picked={pick.muscle} />;
  if (view === "muscles" && muscles.length) box = <Muscles rows={muscles} picked={pick.muscle} />;
  if (plan?.plan) box = <OnPlan pct={plan.lines[1]} />;

  return (
    <>
      <Range lead={scope === "all" ? "Everything" : "Regular"} rest={`last ${weeks} weeks`} />
      {box}
      {sets > 0 ? (
        <p className="glance__line glance__opt" data-x="">
          <b className="glance__num">{sets.toFixed(1)}</b> sets a week, across {muscles.length}{" "}
          {muscles.length === 1 ? "muscle" : "muscles"}
        </p>
      ) : null}
    </>
  );
}

/** The same place with one block open: how far in, and how it is going against its plan. */
export function BlockGlance({ summary }) {
  const { run, progress } = summary;
  const pace = overallPace(summary.lifts);
  const tone = pace == null ? "" : pace.pct > 2 ? " is-up" : pace.pct < -2 ? " is-down" : "";
  const weeks = Array.from({ length: run.weeksTotal || 0 }, (_, i) => i + 1);
  return (
    <>
      <Range lead="Blocks" rest={run.endedAt ? "ended" : "running now"} />
      <button type="button" className="glance__box" onClick={pullUpPage}>
        <i className="glance__edge" data-x="" aria-hidden="true" />
        <span className="glance__name">
          <span data-g="block">{run.name || `Block ${run.id}`}</span>
        </span>
        <span className="glance__split">
          <span className="glance__big" data-x="">
            Week {run.currentWeek} of {run.weeksTotal}
          </span>
          {pace ? (
            <span className={`glance__gain${tone}`} data-x="">
              {signedPct(pace.pct)}
            </span>
          ) : null}
        </span>
        <span className="glance__split glance__note" data-x="">
          <span>
            {progress.daysDone} of {progress.daysTotal} days done
          </span>
          {pace ? <span>against plan</span> : null}
        </span>
        <span className="glance__weeks" data-x="" aria-hidden="true">
          {weeks.map((w) => (
            <i key={w} className={run.endedAt || w < run.currentWeek ? "is-done" : w === run.currentWeek ? "is-now" : ""} />
          ))}
        </span>
      </button>
    </>
  );
}
