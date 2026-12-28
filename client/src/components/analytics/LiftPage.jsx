import { useEffect, useState } from "react";
import * as analyticsApi from "../../api/analyticsApi.js";
import { setArenaPick } from "../../lib/arenaPick.js";
import { localDayRange } from "../../lib/dateRange.js";
import { parseExerciseParam } from "../../lib/liftIdentity.js";
import { gainBasis } from "../../lib/liftWords.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatEstimate, formatWeight, plainWeight, roundToPlate } from "../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { ErrorMessage } from "../ErrorMessage.jsx";
import { LiftFrame } from "../lifts/LiftFrame.jsx";
import { CountUp } from "../motion/CountUp.jsx";
import { ChartTableToggle } from "./ChartTableToggle.jsx";
import { HowCalculatedButton } from "./HowCalculatedButton.jsx";
import { GainNumber } from "./LiftNumbers.jsx";
import { LineHistoryChart } from "./LineHistoryChart.jsx";
import { WeeklyVolumeMini } from "./WeeklyVolumeMini.jsx";

const HOW_REP_MAXES =
  "The most you could lift for each number of reps, worked out from your best 1RM guess (Epley). The 1 is that guess; the rest are rounded to plates you can actually load. Faded ones are outside the reps you have logged, so they are less sure.";
const HOW_MATCHED_EFFORT =
  "Compares your estimated 1RM only across sets you took at the same RIR (RPE counts too: RIR = 10 − RPE), so progress shows up even when you never max out. Uses the RIR you log most often for this exercise; needs 2 or more sessions at the same RIR.";
const HOW_E1RM =
  "Each point is your best estimated 1RM for that session (Epley), using the heaviest comparable set you logged that day.";

const MAXES = [
  { value: "bars", label: "Rep maxes" },
  { value: "e1rm", label: "1RM guess" },
];

const day = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const setText = (s) => `${formatWeight(s.weight)}${s.reps != null ? ` × ${formatRepsValue(s.reps)}` : ""}`;

/** What you could load for each rep count. A tap loads the bar on the platform above. */
function RepMaxes({ name, rows, picked, onPick }) {
  const most = Math.max(...rows.map((r) => r.weight));
  const least = Math.min(...rows.map((r) => r.weight)) * 0.6;
  return (
    <div className="rm" role="group" aria-label={`Rep maxes for ${name}`}>
      {rows.map((r, i) => {
        /* The 1 is the 1RM guess itself, the same number the graph and Records say. */
        const load = r.reps === 1 ? Math.round(r.weight) : roundToPlate(r.weight, loadWeightUnit());
        return (
          <button
            key={r.reps}
            type="button"
            className={r.extrapolated ? "is-guess" : ""}
            aria-pressed={picked === r.reps}
            aria-label={`${r.reps} ${r.reps === 1 ? "rep" : "reps"}, about ${formatWeight(load)}`}
            style={{ "--row": i }}
            onClick={() => onPick(r.reps, { name, reps: r.reps, weight: load }, r.reps === 1 ? "1RM guess" : `${r.reps} rep max guess`)}
          >
            <span>
              <b>{plainWeight(load)}</b>
              <i style={{ height: `${((r.weight - least) / (most - least)) * 82}%` }} />
            </span>
            {r.reps}
          </button>
        );
      })}
    </div>
  );
}

const heaviest = (name, prs) =>
  prs?.weightPR ? { name, reps: prs.weightPR.reps, weight: prs.weightPR.weight, done: true } : null;

/** Your records, then your best sets. A tap on a record puts that set on the platform. */
function Records({ name, prs, sets, lit, picked, onPick }) {
  const rows = [
    prs?.weightPR && { id: "weightPR", label: "Heaviest", pr: prs.weightPR, target: heaviest(name, prs) },
    prs?.repsAtWeightPR && {
      id: "repsAtWeightPR",
      label: "Most reps",
      pr: prs.repsAtWeightPR,
      target: { name, reps: prs.repsAtWeightPR.reps, weight: prs.repsAtWeightPR.weight, done: true },
    },
    prs?.e1rmPR && {
      id: "e1rmPR",
      label: "Best 1RM guess",
      pr: prs.e1rmPR,
      value: formatEstimate(prs.e1rmPR.value),
      target: { name, reps: 1, weight: Math.round(prs.e1rmPR.value) },
    },
  ].filter(Boolean);
  if (!rows.length) return <p className="muted small">Log a weighted set with reps and your records show here.</p>;
  return (
    <>
      <ul className="rc">
        {rows.map((r, i) => (
          <li key={r.id} style={{ "--row": i }}>
            <button
              type="button"
              className={lit === r.id ? "is-landed" : ""}
              aria-pressed={picked === r.id}
              onClick={() => onPick(r.id, r.target, r.id === "e1rmPR" ? "best 1RM guess" : `${r.label.toLowerCase()}, ${day(r.pr.performedAt)}`)}
            >
              <span>{r.label}</span>
              <b>{r.value ?? setText(r.pr)}</b>
              <span>{day(r.pr.performedAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      {sets?.length > 1 ? (
        <>
          <h3 className="rc-more">Best sets</h3>
          <ul className="rc rc--sets">
            {sets.map((s, i) => (
              <li key={`${s.performedAt}-${s.weight}-${s.reps}`} style={{ "--row": i + rows.length }}>
                <b>{setText(s)}</b>
                <span>{day(s.performedAt)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function SetsAWeek({ detail, weeks }) {
  const { totals } = detail;
  return (
    <>
      <WeeklyVolumeMini weeklyVolume={detail.weeklyVolume ?? []} weeks={weeks} />
      {totals ? (
        <p className="lp__totals">
          <span>
            <b><CountUp text={String(totals.sessions)} /></b> {totals.sessions === 1 ? "workout" : "workouts"}
          </span>
          <span>
            <b><CountUp text={String(totals.sets)} /></b> {totals.sets === 1 ? "set" : "sets"}
          </span>
          {totals.stimulatingSets != null ? (
            <span>
              <b><CountUp text={String(Math.round(totals.stimulatingSets))} /></b> hard sets
            </span>
          ) : null}
          <span>all time</span>
        </p>
      ) : null}
    </>
  );
}

/** One lift from the list. `row`: its row there (lib/liftGroups.js), or undefined when the list has none. */
export function LiftPage({ id, row, weeks, scope, record, onBack }) {
  const [got, setGot] = useState({ detail: null, error: null });
  const [pick, setPick] = useState(null); // what was tapped: { key, target, note }
  const picked = pick?.key ?? null;
  const [maxes, setMaxes] = useState("bars"); // Rep maxes: the bars, or the 1RM guess over time
  /* Grown out of its row, the graph is already drawn. */
  const [grown, setGrown] = useState(() => document.documentElement.dataset.morph != null);
  const st = row?.st;
  const lift = st?.exerciseId ?? null;
  const { detail, error } = got;
  const name = row?.name ?? detail?.name ?? "This lift";

  useEffect(() => {
    let on = true;
    analyticsApi
      .getExerciseDetail({ ...parseExerciseParam(id), ...localDayRange(weeks * 7), scope })
      .then((next) => on && setGot({ detail: next, error: null }))
      .catch((err) => on && setGot((was) => ({ ...was, error: err })));
    return () => {
      on = false;
    };
  }, [id, weeks, scope]);

  /* Nothing in range: its heaviest set stands there, never another lift. */
  const rest = lift == null ? heaviest(name, detail?.personalRecords) : null;
  const restKey = rest ? `${rest.name} ${rest.weight} ${rest.reps}` : null;
  useEffect(() => {
    setArenaPick({ lift, target: rest });
    return () => setArenaPick({ target: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restKey says when `rest` changes
  }, [lift, restKey]);

  const load = (key, target, note) => {
    const off = picked === key;
    setPick(off ? null : { key, target, note });
    setArenaPick({ target: off ? rest : target });
  };

  const top = st?.topSet;
  const inRange = top ? (st.topSetSeries ?? []).map((p) => ({ at: p.performedAt, value: p.weight })) : [];
  const guesses = (detail?.e1rmHistory ?? []).map((p) => ({ at: p.date, value: p.e1rm }));
  const reset = () => {
    setPick(null);
    setArenaPick({ target: rest });
  };
  const guessGraph = (
    <LineHistoryChart
      height={window.innerHeight < 720 ? 128 : 190}
      points={guesses}
      format={formatEstimate}
      label={`${name} estimated 1RM`}
    />
  );
  const allTime = (
    <>
      all time <HowCalculatedButton title="1RM guess" copy={HOW_E1RM} />
    </>
  );
  const wait = error ? (
    error.status === 404 ? (
      <p className="muted small">{scope === "regular" ? "You have only done this one in a block." : "No sets logged for this lift."}</p>
    ) : (
      <ErrorMessage error={error} />
    )
  ) : (
    <div className="skeleton__block lp__wait" role="status" aria-label="Loading" />
  );
  const tabs = [
    {
      id: "graph",
      label: "Graph",
      /* Nothing in these weeks: the 1RM guess goes back further, so it stands in. */
      body: inRange.length || guesses.length ? (
        <>
          <div className={`lp__graph${grown ? " is-grown" : ""}`} data-vt="graph">
            {inRange.length ? (
              <LineHistoryChart
                height={window.innerHeight < 720 ? 128 : 190}
                points={inRange}
                format={formatWeight}
                label={`${name} top set`}
              />
            ) : (
              guessGraph
            )}
          </div>
          <p className="lp__hint">{inRange.length ? `Top set, last ${weeks} weeks` : <>1RM guess, {allTime}</>}</p>
        </>
      ) : detail ? (
        <p className="muted small">Log a weighted set with reps and its graph starts here.</p>
      ) : (
        wait
      ),
    },
    {
      id: "records",
      label: "Records",
      body: detail ? (
        <Records name={name} prs={detail.personalRecords} sets={detail.topSets} lit={record} picked={picked} onPick={load} />
      ) : (
        wait
      ),
    },
    {
      id: "maxes",
      label: "Rep maxes",
      body: detail?.repTargets?.length ? (
        <>
          {maxes === "bars" ? (
            <RepMaxes name={name} rows={detail.repTargets} picked={picked} onPick={load} />
          ) : (
            <div className="lp__graph">{guessGraph}</div>
          )}
          <div className="lp__which">
            <ChartTableToggle
              value={maxes}
              onChange={(v) => {
                setMaxes(v);
                reset();
              }}
              cardName={name}
              options={MAXES}
            />
            <span>
              {maxes === "bars" ? (
                <>
                  Tap one to load it. <HowCalculatedButton title="Rep maxes" copy={HOW_REP_MAXES} />
                </>
              ) : (
                allTime
              )}
            </span>
          </div>
        </>
      ) : detail ? (
        <p className="muted small">Log a weighted set with reps and your rep maxes show here.</p>
      ) : (
        wait
      ),
    },
    { id: "sets", label: "Sets a week", body: detail ? <SetsAWeek detail={detail} weeks={weeks} /> : wait },
  ];
  /* The number up here is the set standing on the platform, so a tap changes it. */
  const held = pick && setText(pick.target) !== (top ? setText(top) : "") ? pick : null;
  const gain = !held && row?.gain && Math.round(row.gain.delta) !== 0 ? row.gain : null;
  let big = rest ? setText(rest) : "";
  if (top) big = setText(top);
  let note = rest ? "heaviest ever" : "";
  if (top) note = row.gain ? gainBasis(row.gain, st) : "top set";
  if (held) {
    big = setText(held.target);
    note = held.note;
  }

  return (
    <LiftFrame
      name={name}
      onBack={onBack}
      big={big}
      gain={gain ? <GainNumber gain={gain} /> : null}
      note={
        <>
          {note}
          {top && !held && row.gain?.kind === "effort" ? (
            <>
              {" "}
              <HowCalculatedButton title="Same effort" copy={HOW_MATCHED_EFFORT} />
            </>
          ) : null}
        </>
      }
      tabs={tabs}
      first={record ? "records" : "graph"}
      onTab={() => {
        setGrown(false);
        reset();
      }}
    />
  );
}
