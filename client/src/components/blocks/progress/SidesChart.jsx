import { useRef, useState } from "react";
import { Said } from "../../lifts/Said.jsx";
import { setText } from "../../../lib/blockFormat.js";
import { niceTicks, plotRange } from "../../../lib/blockPlot.js";
import { formatWeight } from "../../../lib/weightDisplay.js";

const W = 340;
const H = 190;
const M = { l: 34, r: 14, t: 16, b: 24 };
const IW = W - M.l - M.r;
const IH = H - M.t - M.b;

const line = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
const bare = (n) => formatWeight(n).replace(/ (lbs|kg)$/, "");

/** A one-sided lift, left against right, week by week. Tap or drag to read a week. */
export function SidesChart({ lift }) {
  const svgRef = useRef(null);
  const [picked, setPicked] = useState(null);
  const points = lift.weeks ?? [];
  const n = points.length;
  if (n === 0) return null;

  const { min, max } = plotRange(points.flatMap((p) => [p.left?.weight, p.right?.weight, p.planned]));
  const x = (i) => (n <= 1 ? M.l + IW / 2 : M.l + 8 + ((IW - 16) * i) / (n - 1));
  const y = (v) => M.t + IH - (IH * (v - min)) / (max - min);
  const series = (get) =>
    points.flatMap((p, i) => {
      const v = get(p);
      return v == null ? [] : [{ x: x(i), y: y(v), i }];
    });
  const plan = series((p) => p.planned);
  const left = series((p) => p.left?.weight);
  const right = series((p) => p.right?.weight);

  const at = picked ?? points.reduce((last, p, i) => (p.left || p.right ? i : last), 0);
  const week = points[at];
  const every = n > 12 ? 3 : n > 8 ? 2 : 1;
  const bits = [
    ["left", setText(week.left)],
    ["right", setText(week.right)],
    ["plan", setText(week.plannedTop)],
  ];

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

  return (
    <div className="ba-plot" data-no-tab-swipe="">
      <Said week={`Week ${week.week}`} bits={bits} />
      <svg
        ref={svgRef}
        className="ba-plot__svg"
        viewBox={`0 0 ${W} ${H}`}
        tabIndex={0}
        role="img"
        aria-label={`${lift.name}, left and right by block week. Left and right arrows read each week.`}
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
        {plan.length > 1 ? <path className="ba-plot__plan" d={line(plan)} /> : null}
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
      </svg>
      <p className="ba-plot__key" aria-hidden="true">
        <span><i className="ba-key ba-key--did" />left</span>
        <span><i className="ba-key ba-key--right" />right</span>
        {plan.length > 1 ? <span><i className="ba-key ba-key--plan" />the plan</span> : null}
      </p>
    </div>
  );
}
