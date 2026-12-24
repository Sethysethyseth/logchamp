import { loadWeightUnit } from "../../lib/weightUnitPref.js";
import { GearIcon } from "../analytics/GearIcon.jsx";
import "../../styles/whats-new-tour-pictures.css";

/* Charts stretch to the card's width, so points are percent of the plot: the
   lines live in a stretched svg, the dots and numbers in HTML over it. */
const line = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
const spot = ([x, y]) => ({ left: `${x}%`, top: `${y}%` });
const weekly = (ys, from = 0) => ys.map((y, i) => [Number((((from + i) * 100) / 7).toFixed(2)), y]);

function Plot({ children }) {
  return (
    <svg className="wn-pic__plot" viewBox="0 0 100 100" preserveAspectRatio="none">
      {children}
    </svg>
  );
}

/* One room per tab, in the nav's order: what its top shows, and its gear. */
function rooms(kg) {
  return [
    ["Home", "Push day", "incline", kg ? 60 : 135],
    ["Analytics", kg ? "+7.5 kg" : "+15 lbs", "bench", kg ? 92.5 : 200],
    ["History", "Leg day", "rack", kg ? 140 : 315],
    ["Library", "Week 3 of 8", "cable", kg ? 30 : 70],
    ["Profile", "100 workouts", "floor", kg ? 180 : 405],
  ];
}

/* The rooms run behind the phone, so the swipe reads as moving along them. */
function Flow({ kg }) {
  return (
    <>
      <div className="wn-pic__rooms">
        {rooms(kg).map(([tab, fact, kind, weight]) => (
          <div key={tab} className="wn-pic__room">
            <span className="wn-pic__small">{tab}</span>
            <b>{fact}</b>
            <GearIcon kind={kind} weight={weight} />
          </div>
        ))}
      </div>
      <div className="wn-pic__phone">
        <div className="wn-pic__sheet">
          <i />
          <i />
        </div>
        <div className="wn-pic__nav">
          <i /> <i /> <i /> <i /> <i />
          <b />
        </div>
      </div>
      <span className="wn-pic__touch" />
    </>
  );
}

const GAIN = weekly([88, 78, 82, 62, 66, 44, 34, 12]);

function Analytics({ kg, unit }) {
  return (
    <>
      <div className="wn-pic__chart">
        <Plot>
          <path className="wn-pic__grid" d="M0 50H100M0 88H100" />
          <path className="wn-pic__area" d={`${line(GAIN)} V100 H0 Z`} />
        </Plot>
        <div className="wn-pic__draw">
          <Plot>
            <path className="wn-pic__line" d={line(GAIN)} />
          </Plot>
        </div>
        <span className="wn-pic__dot" style={spot(GAIN[0])} />
        <span className="wn-pic__dot wn-pic__dot--end" style={spot(GAIN[7])} />
        <span className="wn-pic__ax wn-pic__ax--from">{kg ? 85 : 185}</span>
        <span className="wn-pic__ax wn-pic__ax--to">{kg ? 92.5 : 200}</span>
      </div>
      <div className="wn-pic__gain">
        <GearIcon kind="bench" weight={kg ? 92.5 : 200} />
        <div>
          <span className="wn-pic__small">Bench press</span>
          <b>
            {kg ? "+7.5" : "+15"} {unit}
          </b>
          <span className="wn-pic__small">same effort</span>
        </div>
      </div>
    </>
  );
}

const PLAN = weekly([89, 82, 75, 68, 61, 54, 47, 40]);
const DID = weekly([96, 84, 66, 61, 42]);
const HIGH = weekly([24, 8, -6], 5);
const MID = weekly([33, 22, 11], 5);
const LOW = weekly([42, 36, 29], 5);
const NOW = DID[4];

/* Same code as the block page: dashed = plan, solid = lifted, shaded = forecast. */
function Blocks({ kg }) {
  return (
    <>
      <div className="wn-pic__chart">
        <Plot>
          <path className="wn-pic__plan" d={line(PLAN)} />
        </Plot>
        <div className="wn-pic__ahead">
          <Plot>
            <path className="wn-pic__band" d={`${line([NOW, ...HIGH, ...[...LOW].reverse()])} Z`} />
            <path className="wn-pic__mid" d={line([NOW, ...MID])} />
          </Plot>
          {MID.map((p) => (
            <span key={p[0]} className="wn-pic__dot wn-pic__dot--guess" style={spot(p)} />
          ))}
        </div>
        <div className="wn-pic__draw">
          <Plot>
            <path className="wn-pic__line" d={line(DID)} />
          </Plot>
          {DID.map((p) => (
            <span key={p[0]} className="wn-pic__dot" style={spot(p)} />
          ))}
        </div>
      </div>
      <div className="wn-pic__lift">
        <GearIcon kind="rack" weight={kg ? 140 : 315} />
        <div>
          <b>Squat</b>
          <span className="wn-pic__small">Week 5 of 8</span>
        </div>
      </div>
      <div className="wn-pic__key">
        <span>
          <i /> Plan
        </span>
        <span>
          <i /> Lifted
        </span>
        <span>
          <i /> Forecast
        </span>
      </div>
    </>
  );
}

const TYPED = ["bulgrian", " split ", "sqat"];

function Search() {
  const before = (w) => TYPED.slice(0, w).join("").length;
  return (
    <>
      <div className="wn-pic__field">
        <svg viewBox="0 0 16 16">
          <path d="M11 7A4 4 0 1 1 3 7A4 4 0 1 1 11 7M10 10L14 14" />
        </svg>
        <span className="wn-pic__typed">
          {TYPED.map((word, w) => (
            <span key={word} className={w === 1 ? undefined : "wn-pic__typo"} style={{ "--n": before(w) + word.length }}>
              {[...word].map((c, i) => (
                <span key={i} className="wn-pic__char" style={{ "--n": before(w) + i }}>
                  {c}
                </span>
              ))}
            </span>
          ))}
        </span>
      </div>
      <div className="wn-pic__hit">
        <GearIcon kind="db" weight={0} />
        <b>Bulgarian Split Squat</b>
      </div>
      <div className="wn-pic__miss">
        <i />
      </div>
    </>
  );
}

const TRAINED = [1, 0, 1, 1, 0, 1, 0];

function Arrange({ kg, unit }) {
  return (
    <div className="wn-pic__board">
      <span className="wn-pic__slot" />
      <div className="wn-pic__tile wn-pic__tile--start">
        <b>Start a workout</b>
      </div>
      <div className="wn-pic__tile wn-pic__tile--week">
        <b>This week</b>
        <span className="wn-pic__days">
          {TRAINED.map((on, i) => (
            <i key={i} className={on ? "is-on" : undefined} />
          ))}
        </span>
      </div>
      <div className="wn-pic__tile wn-pic__tile--recent">
        <b>Recent</b>
        <i />
      </div>
      <div className="wn-pic__tile wn-pic__tile--held">
        <GearIcon kind="floor" weight={kg ? 180 : 405} />
        <div>
          <span className="wn-pic__small">New best</span>
          <b>
            Deadlift {kg ? 180 : 405} {unit}
          </b>
        </div>
        <span className="wn-pic__touch" />
      </div>
    </div>
  );
}

function Ai({ kg, unit }) {
  const [wrong, right] = kg ? [850, 85] : [1850, 185];
  return (
    <>
      <div className="wn-pic__ask">My bench says {wrong}. Fix it?</div>
      <div className="wn-pic__who">
        <svg viewBox="0 0 12 12">
          <path d="M6 0L7.5 4.5L12 6L7.5 7.5L6 12L4.5 7.5L0 6L4.5 4.5Z" />
        </svg>
        Your assistant
      </div>
      <div className="wn-pic__answer">
        <div className="wn-pic__fix">
          <span className="wn-pic__small">Fixed. Bench press</span>
          <b>
            <s>{wrong}</s> {"\u2192"} <em>{right}</em> <small>{unit}</small>
          </b>
        </div>
        <span className="wn-pic__undo">Undo</span>
        <span className="wn-pic__wait">
          <i />
          <i />
          <i />
        </span>
      </div>
    </>
  );
}

const PICTURES = { flow: Flow, analytics: Analytics, blocks: Blocks, search: Search, arrange: Arrange, ai: Ai };

/**
 * The picture on one stop of the What's New tour. Decorative: the stop's own
 * title and line carry the meaning. Each plays once on mount, in CSS only,
 * then rests on a frame that explains the feature by itself.
 */
export function TourPicture({ name }) {
  const Picture = Object.hasOwn(PICTURES, name) ? PICTURES[name] : null;
  if (!Picture) return null;
  const unit = loadWeightUnit();
  return (
    <div className={`wn-pic wn-pic--${name}`} aria-hidden="true">
      <Picture unit={unit} kg={unit === "kg"} />
    </div>
  );
}
