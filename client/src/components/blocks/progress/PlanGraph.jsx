import { useEffect, useRef, useState } from "react";
import { HowCalculatedButton } from "../../analytics/HowCalculatedButton.jsx";
import { niceTicks } from "../../../lib/blockPlot.js";

const LEFT = 40;
const TOP = 20;
/* Air above and below; under zero is fine here (an easy week sits below week 1). */
function range(nums) {
  if (!nums.length) return [0, 1];
  const [lo, hi] = [Math.min(...nums), Math.max(...nums)];
  const pad = Math.max((hi - lo) * 0.1, 1);
  return [lo - pad, hi + pad];
}
const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
const MARK = { done: "Done", open: "Started", next: "Up next", skipped: "Skipped", upcoming: "Planned" };

/**
 * A block, week by week: dashed is the plan, solid is you, shaded is where it is
 * heading, and the small bars are what was guessed before you trained. `days`
 * hangs each week's training days under its column, `foot(row)` a word or two and `sets(row)` the set itself. With `onPick` a week can be tapped.
 */
export function PlanGraph({ rows, fmt, height = 150, days = null, at = null, onPick, label, draw = false, foot = null, sets = null }) {
  const host = useRef(null);
  const [width, setWidth] = useState(0);
  const [drawing, setDrawing] = useState(draw); // once: coming back to the list does not draw it again
  useEffect(() => {
    const t = window.setTimeout(() => setDrawing(false), 1400);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const el = host.current;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [min, max] = range(rows.flatMap((r) => [r.plan, r.you, r.low, r.high, r.callLow, r.callHigh]).filter((v) => v != null));
  const col = (width - LEFT) / rows.length;
  const x = (i) => LEFT + col * (i + 0.5);
  const y = (v) => TOP + (1 - (v - min) / (max - min)) * (height - TOP - 8);
  const line = (key) => rows.flatMap((r, i) => (r[key] == null ? [] : [{ x: x(i), y: y(r[key]), r }]));
  const [plan, you, ahead] = [line("plan"), line("you"), line("ahead")];
  const end = you[you.length - 1];
  const from = end ? [end] : [];
  const band = ahead.length ? `${path([...from, ...line("high"), ...line("low").reverse()])} Z` : "";
  const peak = ahead.reduce((a, p) => (!a || p.r.ahead > a.r.ahead ? p : a), null);
  const Col = onPick ? "button" : "span";
  return (
    <div ref={host} className={`pg${drawing ? " pg--draw" : ""}`} role={onPick ? "group" : "img"} aria-label={label} style={{ "--n": rows.length, "--h": `${height}px`, "--left": `${LEFT}px` }}>
      {width ? (
        <svg width={width} height={height} aria-hidden="true">
          {niceTicks(min, max).map((v) => (
            <g key={v}>
              <line className="pg__grid" x1={LEFT} x2={width} y1={y(v)} y2={y(v)} />
              <text className="pg__ax" x={LEFT - 8} y={y(v) + 4} textAnchor="end">
                {fmt(v)}
              </text>
            </g>
          ))}
          {rows.map((r, i) => (r.callLow == null ? null : <rect key={r.week} className="pg__call" x={x(i) - 7} width={14} y={y(r.callHigh)} height={Math.max(3, y(r.callLow) - y(r.callHigh))} />))}
          {plan.length > 1 ? <path className="pg__plan" d={path(plan)} /> : null}
          {band ? (
            <g className="pg__next">
              <path className="pg__band" d={band} />
              <path className="pg__guess" d={path([...from, ...ahead])} />
              {ahead.map((p) => (
                <circle key={p.r.week} className="pg__ring" cx={p.x} cy={p.y} r="3.5" />
              ))}
            </g>
          ) : null}
          {you.length ? (
            <g className="pg__you">
              <path d={path(you)} />
              {you.map((p) => (
                <circle key={p.r.week} className={p.r.partial ? "is-part" : ""} cx={p.x} cy={p.y} r={p === end ? 5 : 3.5} />
              ))}
            </g>
          ) : null}
          {peak ? (
            <text className="pg__peak" x={Math.min(peak.x, width - 24)} y={Math.max(12, y(peak.r.high) - 6)} textAnchor="middle">
              {fmt(peak.r.ahead)}
            </text>
          ) : null}
        </svg>
      ) : null}
      <div className="pg__cols">
        {rows.map((r) => (
          <Col key={r.week} {...(onPick ? { type: "button", "aria-pressed": at === r.week, "aria-label": `Week ${r.week}`, onClick: () => onPick(r.week) } : {})} className={`pg__col${at === r.week ? " is-at" : ""}`}>
            {days ? (
              <span className="pg__days">
                {days
                  .filter((d) => d.week === r.week)
                  .map((d) => (
                    <i key={d.day} className={`is-${d.status}`} title={`${d.name}: ${MARK[d.status]}`}>
                      {d.status === "open" ? <b style={{ width: `${Math.min(1, d.loggedSets / (d.plannedSets || 1)) * 100}%` }} /> : null}
                    </i>
                  ))}
              </span>
            ) : null}
            <span className="pg__week">W{r.week}</span>
            {foot ? <span className="pg__foot">{foot(r)}</span> : null}
            {sets ? <b className="pg__set">{sets(r)}</b> : null}
          </Col>
        ))}
      </div>
    </div>
  );
}

const HOW_GUESS =
  "Our guess takes your plan for the weeks ahead and moves it by how far above or below plan you have been lifting. With no planned weights it follows your own trend. The shaded range widens the further ahead it looks and the more your weeks vary. It is an estimate, not a promise.";

/** What the lines mean. `how`: with the button that says where the guess comes from (not inside another button). */
export function PlanKey({ called = true, how = false }) {
  return (
    <p className="pg-key">
      <span><i className="is-you" aria-hidden="true" />you</span>
      <span><i className="is-plan" aria-hidden="true" />the plan</span>
      <span>
        <i className="is-next" aria-hidden="true" />our guess{how ? <HowCalculatedButton title="Our guess" copy={HOW_GUESS} /> : null}
      </span>
      {called ? <span><i className="is-call" aria-hidden="true" />past guesses</span> : null}
    </p>
  );
}
