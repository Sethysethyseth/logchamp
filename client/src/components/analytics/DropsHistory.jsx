import { useEffect, useRef, useState } from "react";
import "../../styles/analytics-lifts.css";
import "../../styles/drop-sets.css";
import { niceTicks, plotRange } from "../../lib/blockPlot.js";
import { dropsVerdict, stepScore } from "../../lib/dropSets.js";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { plainWeight } from "../../lib/weightDisplay.js";

const PAD = { top: 12, right: 52, bottom: 22, left: 40 };
const SHADES = ["100%", "74%", "54%", "40%"]; // one colour, lighter as the weight goes down
const shade = (i) => SHADES[Math.min(i, SHADES.length - 1)];
const shortDate = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Drop sets against drop sets: a line for each step (start, drop 1, drop 2), so
 * more weight or more reps on any of them shows.
 *
 * @param {{ date: string, total: number, steps: { weight: number, reps: number }[] }[]} props.days server analytics/dropSets.js
 * @param {{ from: number, to: number }} [props.span] the dates on screen; left out = the days' own
 */
export function DropsHistory({ name, days, span, height: H = 230 }) {
  const hostRef = useRef(null);
  const [W, setW] = useState(0);
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    setW(host.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setW(Math.round(entry.contentRect.width)));
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  const n = days.length;
  const at = days.map((d) => new Date(d.date).getTime());
  const from = span?.from ?? at[0];
  const to = span?.to ?? at[n - 1];
  const shown = Math.min(picked ?? n - 1, n - 1);
  const verdict = dropsVerdict(days);

  const plotW = Math.max(1, W - PAD.left - PAD.right);
  const x = at.map((v) => PAD.left + 6 + (to > from ? (v - from) / (to - from) : 0.5) * (plotW - 12));
  const { min, max } = plotRange(days.flatMap((d) => d.steps.map(stepScore)));
  const y = (v) => PAD.top + (1 - (v - min) / (max - min)) * (H - PAD.bottom - PAD.top);
  const longest = Math.max(...days.map((d) => d.steps.length));
  const lines = Array.from({ length: longest }, (_, k) =>
    days.flatMap((d, i) => (d.steps[k] ? [{ i, x: x[i], y: y(stepScore(d.steps[k])) }] : []))
  );

  function nearest(clientX) {
    const px = clientX - hostRef.current.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < n; i += 1) if (Math.abs(x[i] - px) < Math.abs(x[best] - px)) best = i;
    setPicked(best);
  }

  function onKeyDown(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setPicked(Math.min(n - 1, Math.max(0, shown + step)));
  }

  return (
    <div className="sides">
      <p className="sides__verdict">
        <b>{verdict.text}</b>
        <span>{verdict.was}</span>
      </p>
      <p className="bv-said" aria-live="polite">
        <b>{shortDate(at[shown])}</b>
        <span>
          <em>{days[shown].steps.map((s) => `${plainWeight(s.weight)} × ${formatRepsValue(s.reps)}`).join(", ")}</em>
        </span>
      </p>
      <div
        ref={hostRef}
        className="sides__plot"
        style={{ height: H }}
        tabIndex={0}
        role="group"
        data-no-tab-swipe=""
        aria-label={`${name}, drop sets. ${verdict.text} ${verdict.was}. ${n} workouts. Arrow keys read each one.`}
        onKeyDown={onKeyDown}
        onPointerMove={(e) => nearest(e.clientX)}
        onPointerDown={(e) => nearest(e.clientX)}
      >
        {W > 0 ? (
          <svg width={W} height={H} aria-hidden="true">
            {niceTicks(min, max).map((v) => (
              <g key={v}>
                <line className="line-history__grid" x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} />
                <text className="line-history__axis" x={PAD.left - 8} y={y(v) + 4} textAnchor="end">
                  {plainWeight(v)}
                </text>
              </g>
            ))}
            <line className="line-history__cross" x1={x[shown]} x2={x[shown]} y1={PAD.top} y2={H - PAD.bottom} />
            <g className="sides__lines">
              {lines.map((line, k) => (
                <g key={k} className="drops-graph__step" style={{ "--shade": shade(k) }}>
                  <polyline points={line.map((p) => `${p.x},${p.y}`).join(" ")} />
                  {line.map((p) => (
                    <circle key={p.i} cx={p.x} cy={p.y} r={p.i === shown ? 5 : 3.5} />
                  ))}
                  <text className="line-history__axis" x={W - PAD.right + 8} y={line.at(-1).y + 4}>
                    {k === 0 ? "start" : `drop ${k}`}
                  </text>
                </g>
              ))}
            </g>
            <text className="line-history__axis" x={PAD.left} y={H - 5}>
              {shortDate(from)}
            </text>
            {to > from ? (
              <text className="line-history__axis" x={W - PAD.right} y={H - 5} textAnchor="end">
                {span ? "today" : shortDate(to)}
              </text>
            ) : null}
          </svg>
        ) : null}
      </div>
    </div>
  );
}
