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
import { ChartTableToggle } from "./ChartTableToggle.jsx";
import { HowCalculatedButton } from "./HowCalculatedButton.jsx";
import { GainNumber } from "./LiftNumbers.jsx";
import { LiftRecords } from "./LiftRecords.jsx";
import { LineHistoryChart } from "./LineHistoryChart.jsx";
import { DropsHistory } from "./DropsHistory.jsx";
import { SidesHistory } from "./SidesHistory.jsx";

const HOW_REP_MAXES =
  "The most you could lift for each number of reps, worked out from your best 1RM guess (Epley). The 1 is that guess; the rest are rounded to plates you can actually load. Faded ones are outside the reps you have logged, so they are less sure.";
const HOW_MATCHED_EFFORT =
  "Compares your estimated 1RM only across sets you took at the same RIR (RPE counts too: RIR = 10 − RPE), so progress shows up even when you never max out. Uses the RIR you log most often for this exercise; needs 2 or more sessions at the same RIR.";
const HOW_E1RM =
  "Each point is your best estimated 1RM for that session (Epley), using the heaviest comparable set you logged that day.";

const HOW_SIDES =
  "Each side's best 1RM guess (Epley) in each workout. The percent is how much stronger one side is than the other. Under 5% counts as balanced: that is a rep or a small plate. It needs 3 workouts with both sides.";

const HOW_DROPS =
  "A line for each step of your heaviest drop set in each workout: weight and reps together, as a 1RM guess. The percent compares your newest with your first, step by step, on the steps both have. It needs 3 workouts with one. The lighter steps never touch your top set, records or 1RM guess. Each one counts as a set in your sets a week.";

const GRAPHS = [
  { value: "top", label: "Top set" },
  { value: "sides", label: "Left and right" },
  { value: "drops", label: "Drop sets" },
];

const HOW_BY_SIDE =
  "Each arm or leg has its own, from the sets you logged for it. Both is the sets you logged without a side.";

const SIDES = [
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "both", label: "Both" },
];

const MAXES = [
  { value: "bars", label: "Rep maxes" },
  { value: "e1rm", label: "1RM guess" },
];

const setText = (s) => `${formatWeight(s.weight)}${s.reps != null ? ` × ${formatRepsValue(s.reps)}` : ""}`;

/** What you could load for each rep count. A tap loads the bar on the platform above.
    `other`: the other arm's rows, a mark across each bar on the same scale. */
function RepMaxes({ name, load: lift = name, rows, other, picked, onPick }) {
  const all = [...rows, ...(other ?? [])].map((r) => r.weight);
  const most = Math.max(...all);
  const least = Math.min(...all) * 0.6;
  const tall = (weight) => `${((weight - least) / (most - least)) * 82}%`;
  return (
    <div className={`rm${other ? " rm--sides" : ""}`} role="group" aria-label={`Rep maxes for ${name}`}>
      {rows.map((r, i) => {
        /* The 1 is the 1RM guess itself, the same number the graph says. */
        const load = r.reps === 1 ? Math.round(r.weight) : roundToPlate(r.weight, loadWeightUnit());
        return (
          <button
            key={r.reps}
            type="button"
            className={r.extrapolated ? "is-guess" : ""}
            aria-pressed={picked === r.reps}
            aria-label={`${r.reps} ${r.reps === 1 ? "rep" : "reps"}, about ${formatWeight(load)}`}
            style={{ "--row": i }}
            onClick={() => onPick(r.reps, { name: lift, reps: r.reps, weight: load }, r.reps === 1 ? "1RM guess" : `${r.reps} rep max guess`)}
          >
            <span>
              <b style={other ? { bottom: tall(Math.max(r.weight, other[i].weight)) } : undefined}>{plainWeight(load)}</b>
              <i style={{ height: tall(r.weight) }} />
              {other ? <s style={{ bottom: tall(other[i].weight) }} aria-hidden="true" /> : null}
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

/** One lift from the list. `row`: its row there (lib/liftGroups.js), or undefined when the list has none. */
export function LiftPage({ id, row, weeks, scope, record, onBack }) {
  const [got, setGot] = useState({ detail: null, error: null });
  const [pick, setPick] = useState(null); // what was tapped: { key, target, note }
  const picked = pick?.key ?? null;
  const [maxes, setMaxes] = useState("bars"); // Rep maxes: the bars, or the 1RM guess over time
  const [graph, setGraph] = useState("top"); // Graph, for a one-sided lift: its top set, or left against right
  const [sidePick, setSidePick] = useState(null); // Records, Rep maxes: which arm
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

  const reset = () => {
    setPick(null);
    setArenaPick({ target: rest });
  };
  const load = (key, target, note) => {
    if (picked === key) return reset();
    setPick({ key, target, note });
    setArenaPick({ target });
  };

  const top = st?.topSet;
  const inRange = top ? (st.topSetSeries ?? []).map((p) => ({ at: p.performedAt, value: p.weight, text: setText(p) })) : [];
  /* An exercise with no muscles picked has no counted sets: no bars then, only the line. */
  const counted = detail?.weeklyVolume?.slice(-weeks).map((w) => w.effectiveSets);
  const weekDrops = detail?.weeklyVolume?.slice(-weeks).map((w) => w.drops ?? 0);
  const weekSets = counted?.length === weeks && counted.some((n) => n > 0) ? counted : null;
  const rangeEnd = new Date(localDayRange(1).to).getTime() + 1; // midnight tonight
  /* Nothing by side in these weeks: all of it, like the 1RM guess. */
  const sideDays = detail?.sides ?? [];
  const sideFrom = rangeEnd - weeks * 7 * 864e5;
  const sidesInRange = sideDays.filter((d) => new Date(d.date).getTime() >= sideFrom);
  const dropDays = detail?.dropSets ?? [];
  const dropsInRange = dropDays.filter((d) => new Date(d.date).getTime() >= sideFrom);
  const graphs = GRAPHS.filter((g) => ({ top: true, sides: sideDays.length > 0, drops: dropDays.length > 0 })[g.value]);
  const guesses = (detail?.e1rmHistory ?? []).map((p) => ({ at: p.date, value: p.e1rm }));
  const guessGraph = (
    <LineHistoryChart
      height={window.innerHeight < 720 ? 128 : 190}
      points={guesses}
      format={formatEstimate}
      label={`${name} estimated 1RM`}
    />
  );
  /* Records and Rep maxes, one arm at a time. A record from Home opens on the arm that set it. */
  const bySide = detail?.bySide ?? null;
  const sideOptions = SIDES.filter((s) => bySide?.[s.value]);
  const setIt = (s) =>
    record && ["weight", "reps", "performedAt"].every((k) => bySide[s.value].personalRecords[record]?.[k] === detail.personalRecords[record]?.[k]);
  const side = sidePick ?? (sideOptions.find(setIt) ?? sideOptions[0])?.value ?? null;
  const own = side ? bySide[side] : detail;
  const otherSide = { left: "right", right: "left" }[side] ?? null;
  const other = otherSide ? bySide[otherSide] : null;
  const ownName = side && side !== "both" ? `${name}, ${side} side` : name;
  const sideNote = side && side !== "both" ? `, ${side}` : "";
  const whichSide = (hint) => (
    <div className="lp__which lp__which--top">
      <ChartTableToggle
        value={side}
        onChange={(v) => {
          setSidePick(v);
          reset();
        }}
        cardName={name}
        options={sideOptions}
      />
      <span>
        {hint} <HowCalculatedButton title="Left and right" copy={HOW_BY_SIDE} />
      </span>
    </div>
  );
  const allTime = (
    <>
      all time <HowCalculatedButton title="1RM guess" copy={HOW_E1RM} />
    </>
  );
  const whichGraph = graphs.length > 1 ? (
    <div className="lp__which">
      <ChartTableToggle
        value={graph}
        onChange={(v) => {
          setGrown(false);
          setGraph(v);
        }}
        cardName={name}
        options={graphs}
      />
      {graph === "drops" ? (
        <span>
          1RM guess, {dropsInRange.length ? `last ${weeks} weeks` : "all time"} <HowCalculatedButton title="Drop sets" copy={HOW_DROPS} />
        </span>
      ) : null}
      {graph === "sides" ? (
        <span>
          1RM guess, {sidesInRange.length ? `last ${weeks} weeks` : "all time"} <HowCalculatedButton title="Left and right" copy={HOW_SIDES} />
        </span>
      ) : null}
    </div>
  ) : null;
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
      body: graph === "sides" && sideDays.length ? (
        <>
          <SidesHistory
            name={name}
            days={sidesInRange.length ? sidesInRange : sideDays}
            span={sidesInRange.length ? { from: sideFrom, to: rangeEnd } : undefined}
            height={window.innerHeight < 720 ? 184 : 230}
          />
          {whichGraph}
        </>
      ) : graph === "drops" && dropDays.length ? (
        <>
          <DropsHistory
            name={name}
            days={dropsInRange.length ? dropsInRange : dropDays}
            span={dropsInRange.length ? { from: sideFrom, to: rangeEnd } : undefined}
            height={window.innerHeight < 720 ? 184 : 230}
          />
          {whichGraph}
        </>
      ) : inRange.length || guesses.length ? (
        <>
          <div className={`lp__graph${grown ? " is-grown" : ""}`} data-vt="graph">
            {inRange.length ? (
              <LineHistoryChart
                height={window.innerHeight < 720 ? 168 : 218}
                points={inRange}
                weeks={detail && !weekSets ? undefined : { end: rangeEnd, count: weeks, sets: weekSets, drops: weekDrops }}
                format={formatWeight}
                label={`${name} top set`}
              />
            ) : (
              guessGraph
            )}
          </div>
          <p className="lp__hint">{inRange.length ? `Top set${weekSets ? " and sets a week" : ""}${weekSets && weekDrops.some(Boolean) ? " (paler: drops)" : ""}, last ${weeks} weeks` : <>1RM guess, {allTime}</>}</p>
          {whichGraph}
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
        <>
          {side ? whichSide("Each side's own.") : null}
          <LiftRecords
            key={side}
            name={ownName}
            load={name}
            prs={own.personalRecords}
            climb={own.weightClimb}
            versus={other ? { side: otherSide, prs: other.personalRecords } : null}
            lit={record}
            picked={picked}
            onPick={(key, target, note) => load(key, target, note + sideNote)}
          />
        </>
      ) : (
        wait
      ),
    },
    {
      id: "maxes",
      label: "Rep maxes",
      body: side ? (
        <>
          {whichSide(
            own.repTargets && other?.repTargets ? (
              <>
                <s /> {otherSide} side
              </>
            ) : (
              "Tap one to load it."
            )
          )}
          {own.repTargets?.length ? (
            <RepMaxes
              key={side}
              name={ownName}
              load={name}
              rows={own.repTargets}
              other={other?.repTargets}
              picked={picked}
              onPick={(key, target, note) => load(key, target, note + sideNote)}
            />
          ) : (
            <p className="muted small">Log a weighted set with reps on this side and its rep maxes show here.</p>
          )}
        </>
      ) : detail?.repTargets?.length ? (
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
