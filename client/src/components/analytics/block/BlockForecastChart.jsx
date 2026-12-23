import { useRef, useState } from "react";
import { niceTicks, plotRange } from "../../../lib/blockPlot.js";
import { lastLogged } from "../../../lib/blockView.js";
import { formatWeight } from "../../../lib/weightDisplay.js";
import { loadWeightUnit } from "../../../lib/weightUnitPref.js";
import { liftNumber, setText } from "./format.js";

const W = 340;
const H = 190;
const M = { l: 34, r: 14, t: 16, b: 24 };
const IW = W - M.l - M.r;
const IH = H - M.t - M.b;

const line = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
const bare = (n) => formatWeight(n).replace(/ (lbs|kg)$/, "");

/** Plan, lifted, past calls and the weeks ahead, one entry per block week. */
function pointsOf(lift) {
  const ahead = new Map((lift.forecast?.weeks ?? []).map((w) => [w.week, w]));
  return (lift.weeks ?? []).map((w) => ({ ...w, ahead: ahead.get(w.week) ?? null }));
}

/** The line above the plot: everything known about one week. */
function readout(week, lift, mode) {
  const num = liftNumber(lift.metric);
  const bits = [];
  if (mode === "sides") {
    if (week.left) bits.push(["Left", setText(week.left)]);
    if (week.right) bits.push(["Right", setText(week.right)]);
    if (week.plannedTop) bits.push(["Plan", setText(week.plannedTop)]);
    return bits;
  }
  if (week.top) bits.push(["Did", setText(week.top)]);
  if (week.plannedTop) bits.push(["Plan", setText(week.plannedTop)]);
  if (week.ahead) {
    bits.push(["Forecast", `~${num(week.ahead.value)}`]);
    bits.push(["Likely", `${bare(Math.round(week.ahead.low))} to ${bare(Math.round(week.ahead.high))}`]);
  } else if (week.predicted) {
    bits.push(["We called", `${bare(Math.round(week.predicted.low))} to ${bare(Math.round(week.predicted.high))}`]);
    if (lift.metric === "e1rm" && week.actualValue != null) bits.push(["Est. 1RM", num(week.actualValue)]);
  }
  return bits;
}

/**
 * One lift across the block. Dashed = planned, solid = lifted, shaded = where
 * it is heading (dotted middle, likely range around it). The short bars behind
 * past weeks are what was forecast before that week was trained.
 * `mode` "sides" draws left and right top sets instead, for one-sided lifts.
 */
export function BlockForecastChart({ lift, mode = "chart" }) {
  const svgRef = useRef(null);
  const [picked, setPicked] = useState(null);
  const points = pointsOf(lift);
  const n = points.length;
  if (n === 0) return null;
  const sides = mode === "sides";

  const { min, max } = plotRange(
    points.flatMap((p) =>
      sides
        ? [p.left?.weight, p.right?.weight, p.planned]
        : [p.actualValue, p.plannedValue, p.ahead?.low, p.ahead?.high, p.predicted?.low, p.predicted?.high]
    )
  );
  const x = (i) => (n <= 1 ? M.l + IW / 2 : M.l + 8 + ((IW - 16) * i) / (n - 1));
  const y = (v) => M.t + IH - (IH * (v - min)) / (max - min);
  const series = (get) =>
    points.flatMap((p, i) => {
      const v = get(p);
      return v == null ? [] : [{ x: x(i), y: y(v), i }];
    });

  const plan = series((p) => (sides ? p.planned : p.plannedValue));
  const did = sides ? [] : series((p) => p.actualValue);
  const left = sides ? series((p) => p.left?.weight) : [];
  const right = sides ? series((p) => p.right?.weight) : [];
  const ahead = sides ? [] : series((p) => p.ahead?.value);
  const from = did[did.length - 1] ?? null;
  const band =
    ahead.length > 0
      ? line([
          ...(from ? [from] : []),
          ...ahead.map((p) => ({ x: p.x, y: y(points[p.i].ahead.high) })),
          ...ahead.map((p) => ({ x: p.x, y: y(points[p.i].ahead.low) })).reverse(),
        ]) + " Z"
      : null;

  const last = lastLogged(lift);
  const fallback = Math.max(0, points.findIndex((p) => p.week === (last?.week ?? points[0].week)));
  const at = picked ?? fallback;
  const week = points[at];
  const num = liftNumber(lift.metric);
  const peak = lift.forecast?.peak;
  const peakAt = peak && !sides ? points.findIndex((p) => p.week === peak.week) : -1;
  const every = n > 12 ? 3 : n > 8 ? 2 : 1;

  function pickNear(clientX) {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box?.width) return;
    const px = ((clientX - box.left) * W) / box.width;
    let best = 0;
    for (let i = 1; i < n; i += 1) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setPicked(best);
  }

  function onKeyDown(e) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    setPicked(Math.min(n - 1, Math.max(0, at + step)));
  }

  const bits = readout(week, lift, mode);
  return (
    <div className="ba-plot" data-no-tab-swipe="">
      <p className="ba-plot__read" aria-live="polite">
        <strong>Week {week.week}</strong>
        {bits.length === 0 ? <span>nothing planned or logged</span> : null}
        {bits.map(([label, value]) => (
          <span key={label}>
            <em>{label}</em> {value}
          </span>
        ))}
      </p>
      <svg
        ref={svgRef}
        className="ba-plot__svg"
        viewBox={`0 0 ${W} ${H}`}
        tabIndex={0}
        role="img"
        aria-label={`${lift.name} by block week${peakAt >= 0 ? `, heading for about ${num(peak.value)} in week ${peak.week}` : ""}. Left and right arrows read each week.`}
        onPointerMove={(e) => pickNear(e.clientX)}
        onPointerDown={(e) => pickNear(e.clientX)}
        onKeyDown={onKeyDown}
      >
        {niceTicks(min, max).map((v) => (
          <g key={v}>
            <line className="ba-plot__grid" x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} />
            <text className="ba-plot__ax" x={M.l - 6} y={y(v) + 3.5} textAnchor="end">
              {bare(v)}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          i % every === 0 || i === n - 1 ? (
            <text key={p.week} className={`ba-plot__ax${i === at ? " is-at" : ""}`} x={x(i)} y={H - 6} textAnchor="middle">
              W{p.week}
            </text>
          ) : null
        )}
        <line className="ba-plot__at" x1={x(at)} x2={x(at)} y1={M.t} y2={M.t + IH} />

        {sides
          ? null
          : points.map((p, i) =>
              p.predicted ? (
                <rect
                  key={p.week}
                  className="ba-plot__called"
                  x={x(i) - 6}
                  width={12}
                  y={y(p.predicted.high)}
                  height={Math.max(3, y(p.predicted.low) - y(p.predicted.high))}
                  rx={3}
                />
              ) : null
            )}
        {plan.length > 1 ? <path className="ba-plot__plan" d={line(plan)} /> : null}
        {plan.length === 1 ? <circle className="ba-plot__plan-dot" cx={plan[0].x} cy={plan[0].y} r={3.5} /> : null}

        {band ? (
          <g className="ba-plot__ahead">
            <path className="ba-plot__band" d={band} />
            <path className="ba-plot__mid" d={line([...(from ? [from] : []), ...ahead])} />
            {ahead.map((p) => (
              <circle key={p.i} className="ba-plot__guess" cx={p.x} cy={p.y} r={4} />
            ))}
          </g>
        ) : null}

        {did.length ? (
          <g className="ba-plot__did">
            <path className="ba-plot__line" d={line(did)} />
            {did.map((p) => (
              <circle key={p.i} className="ba-plot__dot" cx={p.x} cy={p.y} r={p === from ? 5 : 4} />
            ))}
          </g>
        ) : null}
        {sides ? (
          <g className="ba-plot__did">
            <path className="ba-plot__line" d={line(left)} />
            {left.map((p) => (
              <circle key={p.i} className="ba-plot__dot" cx={p.x} cy={p.y} r={4} />
            ))}
            <path className="ba-plot__line ba-plot__line--right" d={line(right)} />
            {right.map((p) => (
              <rect key={p.i} className="ba-plot__dot ba-plot__dot--right" x={p.x - 3.5} y={p.y - 3.5} width={7} height={7} />
            ))}
          </g>
        ) : null}

        {peakAt >= 0 ? (
          <text
            className="ba-plot__peak"
            x={Math.min(x(peakAt), W - M.r - 14)}
            y={Math.max(11, y(points[peakAt].ahead.high) - 6)}
            textAnchor={peakAt === n - 1 ? "end" : "middle"}
          >
            ~{bare(Math.round(peak.value))}
          </text>
        ) : null}
      </svg>
      <p className="ba-plot__key" aria-hidden="true">
        {sides ? (
          <>
            <span><i className="ba-key ba-key--did" />Left</span>
            <span><i className="ba-key ba-key--right" />Right</span>
          </>
        ) : did.length ? (
          <span><i className="ba-key ba-key--did" />Lifted</span>
        ) : null}
        {plan.length ? <span><i className="ba-key ba-key--plan" />Planned</span> : null}
        {band ? <span><i className="ba-key ba-key--ahead" />Forecast</span> : null}
        {!sides && points.some((p) => p.predicted) ? (
          <span><i className="ba-key ba-key--called" />What we called</span>
        ) : null}
      </p>
    </div>
  );
}

/** The same numbers as a table. */
export function BlockForecastTable({ lift }) {
  const points = pointsOf(lift);
  return (
    <div className="table-scroll">
      <table className="data-table ba-table">
        <caption>
          Weight in {loadWeightUnit()} × reps.
          {lift.metric === "e1rm" ? " Forecast is the estimated 1RM." : ""}
        </caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            {lift.perSide ? (
              <>
                <th scope="col">Left</th>
                <th scope="col">Right</th>
              </>
            ) : (
              <th scope="col">Lifted</th>
            )}
            <th scope="col">Planned</th>
            <th scope="col">Forecast</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => {
            const call = p.ahead ?? p.predicted;
            return (
              <tr key={p.week}>
                <td>W{p.week}</td>
                {lift.perSide ? (
                  <>
                    <td className="num">{setText(p.left, "") ?? "-"}</td>
                    <td className="num">{setText(p.right, "") ?? "-"}</td>
                  </>
                ) : (
                  <td className="num">{setText(p.top, "") ?? "-"}</td>
                )}
                <td className="num">{setText(p.plannedTop, "") ?? "-"}</td>
                <td className="num">{call ? `~${lift.metric === "e1rm" ? Math.round(call.value) : formatWeight(call.value, "").trim()}` : "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
