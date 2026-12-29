import { formatRepsValue } from "../../lib/repsDisplay.js";
import { formatWeight, plainWeight } from "../../lib/weightDisplay.js";

const DAY = 864e5;
const STEPS = 7; // what fits a phone with its weights and dates still readable
const TALL = 104;
const SHORT = 84;

const midnight = (at) => new Date(at).setHours(0, 0, 0, 0);
const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
const date = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const repsText = (n) => `${formatRepsValue(n)} ${Number(n) === 1 ? "rep" : "reps"}`;

const isFresh = (iso) => daysBetween(iso, Date.now()) < 7;

function ago(iso) {
  const n = daysBetween(iso, Date.now());
  if (n <= 0) return "today";
  if (n === 1) return "yesterday";
  return n < 60 ? `${n} days ago` : date(iso);
}

/** Every time the heaviest went up, as steps. A tap loads that day's record again. */
function Climb({ steps, height, picked, onPick }) {
  const lo = steps[0].weight;
  const span = steps[steps.length - 1].weight - lo || 1;
  return (
    <div className="st st--records" role="group" aria-label="Each time you beat your heaviest" style={{ "--n": steps.length, "--h": `${height}px` }}>
      {steps.map((s, i) => (
        <button
          key={s.performedAt}
          type="button"
          className="is-done"
          aria-pressed={picked === s.key}
          aria-label={`${formatWeight(s.weight)} for ${repsText(s.reps)}, ${date(s.performedAt)}`}
          style={{ "--row": i }}
          onClick={() => onPick(s)}
        >
          <span className="st__col">
            <span className="st__step" style={{ height: `${26 + ((s.weight - lo) / span) * (height - 50)}px` }}>
              <em>× {formatRepsValue(s.reps)}</em>
            </span>
            <b style={{ bottom: `${30 + ((s.weight - lo) / span) * (height - 50)}px` }}>{plainWeight(s.weight)}</b>
          </span>
          {date(s.performedAt)}
        </button>
      ))}
    </div>
  );
}

/**
 * Your records on one lift: the two that stand, then the climb to the heaviest.
 * A tap puts that set on the platform, a second one lets go of it.
 *
 * `load`: the lift's plain name for the platform, when `name` says more.
 * `versus`: { side, prs }, the other arm's records, said on each card.
 */
export function LiftRecords({ name, load = name, prs, climb, versus, lit, picked, onPick }) {
  const all = climb ?? [];
  const steps = all
    .map((s, i) => {
      const next = all[i + 1];
      const held = next ? daysBetween(s.performedAt, next.performedAt) : 0;
      return {
        ...s,
        key: next ? s.performedAt : "weightPR",
        target: { name: load, reps: s.reps, weight: s.weight, done: true },
        note: next ? `your record for ${held} ${held === 1 ? "day" : "days"}` : "heaviest ever",
      };
    })
    .slice(-STEPS);

  const { weightPR, repsAtWeightPR } = prs ?? {};
  if (!weightPR && !repsAtWeightPR) return <p className="muted small">Log a weighted set with reps and your records show here.</p>;
  const cards = [
    weightPR && {
      id: "weightPR",
      label: "Heaviest",
      big: formatWeight(weightPR.weight),
      small: `for ${repsText(weightPR.reps)}`,
      pr: weightPR,
      note: "heaviest ever",
    },
    repsAtWeightPR && {
      id: "repsAtWeightPR",
      label: "Most reps",
      big: repsText(repsAtWeightPR.reps),
      small: `at ${formatWeight(repsAtWeightPR.weight)}`,
      pr: repsAtWeightPR,
      note: `most reps, ${date(repsAtWeightPR.performedAt)}`,
    },
  ].filter(Boolean);
  const beaten = all.length - 1;

  return (
    <>
      <div className="rcd" role="group" aria-label={`Records for ${name}`}>
        {cards.map((c, i) => {
          const fresh = isFresh(c.pr.performedAt);
          const theirs = versus?.prs[c.id];
          return (
            <button
              key={c.id}
              type="button"
              className={`${fresh ? "is-new" : ""}${lit === c.id ? " is-landed" : ""}`}
              aria-pressed={picked === c.id}
              style={{ "--row": i }}
              onClick={() => onPick(c.id, { name: load, reps: c.pr.reps, weight: c.pr.weight, done: true }, c.note)}
            >
              <span>
                {c.label}
                {fresh ? <em>New</em> : <i>{ago(c.pr.performedAt)}</i>}
              </span>
              <b>{c.big}</b>
              <span>{c.small}</span>
              {theirs ? (
                <span className="rcd__other">
                  {versus.side} {formatWeight(theirs.weight)} × {formatRepsValue(theirs.reps)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {steps.length > 1 ? (
        <>
          <p className="rcd-bar">
            Beaten {beaten} {beaten === 1 ? "time" : "times"} since {date(all[0].performedAt)}
          </p>
          <Climb
            steps={steps}
            height={window.innerHeight < 720 ? SHORT : TALL}
            picked={picked}
            onPick={(s) => onPick(s.key, s.target, s.note)}
          />
        </>
      ) : null}
    </>
  );
}
