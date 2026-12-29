import { useEffect, useRef, useState } from "react";
import "../../styles/analytics-lifts.css";
import { formatRepsValue } from "../../lib/repsDisplay.js";
import { bothSides, gapText, sideGap, sidesVerdict } from "../../lib/sideGap.js";
import { formatWeight, plainWeight } from "../../lib/weightDisplay.js";
import { niceTicks, plotRange } from "../../lib/blockPlot.js";
import { Said } from "../lifts/Said.jsx";

const PAD = { top: 10, right: 12, bottom: 22, left: 40 };
const STRIP = 0.36; // the gap bars' share of the height
const GAP_FLOOR = 10; // a 2% gap never fills the strip

const shortDate = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const setText = (s) => (s ? `${formatWeight(s.weight)} × ${formatRepsValue(s.reps)}` : null);
const points = (list) => list.map((p) => `${p.x},${p.y}`).join(" ");

/**
 * A one-sided lift, left against right: a line for each side with the difference
 * filled in, and under it that difference in percent, workout by workout.
 *
 * @param {object} props
 * @param {{ date: string, left: object|null, right: object|null }[]} props.days server analytics/sides.js
 * @param {{ from: number, to: number }} [props.span] the dates on screen; left out = the days' own
 */
export function SidesHistory({ name, days, span, height: H = 230 }) {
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
  const gaps = days.map((d) => sideGap(d.left?.e1rm, d.right?.e1rm));
  const verdict = sidesVerdict(days);
  const shown = picked ?? Math.max(gaps.findLastIndex((g) => g != null), 0);

  const plotW = Math.max(1, W - PAD.left - PAD.right);
  /* Half a bar of room at each end, so the first and last bars stay inside. */
  const x = at.map((t) => PAD.left + 8 + (to > from ? (t - from) / (to - from) : 0.5) * (plotW - 16));
  const stripTop = Math.round(H - PAD.bottom - H * STRIP);
  const { min, max } = plotRange(days.flatMap((d) => [d.left?.e1rm, d.right?.e1rm]));
  const y = (v) => PAD.top + (1 - (v - min) / (max - min)) * (stripTop - 16 - PAD.top);
  const line = (side) => days.flatMap((d, i) => (d[side] ? [{ x: x[i], y: y(d[side].e1rm), i }] : []));
  const [left, right] = [line("left"), line("right")];
  const both = days.map((_, i) => i).filter((i) => gaps[i] != null);

  /* Each side gets the room its biggest lead needs: none when it never led. */
  const [upMost, downMost] = [1, -1].map((s) => Math.max(0, ...gaps.map((g) => (g ?? 0) * s)));
  const number = 14; // room over a bar for its percent
  const room = H - PAD.bottom - stripTop - (upMost ? number : 0) - (downMost ? number : 0);
  const perPercent = room / Math.max(GAP_FLOOR, upMost + downMost);
  const mid = H - PAD.bottom - (downMost ? number + downMost * perPercent : 0);
  const closest = Math.min(...both.slice(1).map((i, k) => x[i] - x[both[k]]), 40);
  const barW = Math.max(3, Math.min(22, closest - 3));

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

  const day = days[shown];
  return (
    <div className="sides">
      <p className="sides__verdict">
        <b>{verdict.text}</b>
        {verdict.was ? <span>{verdict.was}</span> : null}
      </p>
      <Said
        week={shortDate(at[shown])}
        bits={[
          ["left", setText(day.left)],
          ["right", setText(day.right)],
          ["", gaps[shown] == null ? null : gapText(gaps[shown])],
        ]}
      />
      <div
        ref={hostRef}
        className="sides__plot"
        style={{ height: H }}
        tabIndex={0}
        role="group"
        data-no-tab-swipe=""
        aria-label={`${name}, left against right. ${verdict.text}. ${bothSides(days).length} workouts with both sides. Arrow keys read each workout.`}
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
              {both.length > 1 ? (
                <polygon
                  className="sides__between"
                  points={points([
                    ...both.map((i) => ({ x: x[i], y: y(days[i].left.e1rm) })),
                    ...both.map((i) => ({ x: x[i], y: y(days[i].right.e1rm) })).reverse(),
                  ])}
                />
              ) : null}
              <polyline className="sides__line" points={points(left)} />
              <polyline className="sides__line sides__line--right" points={points(right)} />
              {left.map((p) => (
                <circle key={p.i} className="sides__dot" cx={p.x} cy={p.y} r={p.i === shown ? 5 : 3.5} />
              ))}
              {right.map((p) => {
                const r = p.i === shown ? 4.5 : 3;
                return <rect key={p.i} className="sides__dot sides__dot--right" x={p.x - r} y={p.y - r} width={r * 2} height={r * 2} />;
              })}
            </g>
            {upMost ? (
              <text className="line-history__axis" x={PAD.left - 8} y={mid - 3} textAnchor="end">
                right
              </text>
            ) : null}
            {downMost ? (
              <text className="line-history__axis" x={PAD.left - 8} y={mid + 12} textAnchor="end">
                left
              </text>
            ) : null}
            {both.map((i, k) => {
              const h = Math.max(1.5, Math.abs(gaps[i]) * perPercent);
              const up = gaps[i] > 0;
              return (
                <g key={i} className={`sides__bar${up ? " is-right" : ""}${i === shown ? " is-at" : ""}`} style={{ "--row": k }}>
                  <rect x={x[i] - barW / 2} y={up ? mid - h : mid} width={barW} height={h} />
                  {closest >= 30 || i === shown ? (
                    <text x={x[i]} y={up ? mid - h - 4 : mid + h + 12} textAnchor="middle">
                      {Math.round(Math.abs(gaps[i]))}%
                    </text>
                  ) : null}
                </g>
              );
            })}
            <line className="sides__even" x1={PAD.left} x2={W - PAD.right} y1={mid} y2={mid} />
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
      <p className="sides__key" aria-hidden="true">
        <span><i />left</span>
        <span><i className="is-right" />right</span>
        <span><i className="is-gap" />the difference</span>
      </p>
    </div>
  );
}
