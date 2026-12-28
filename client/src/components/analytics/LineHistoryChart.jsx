import { useEffect, useRef, useState } from "react";
import "../../styles/analytics-lifts.css";

const PAD_TOP = 26;
const PAD_BOTTOM = 24;
const PAD_RIGHT = 10;
const CHAR_W = 6.4;
const DOT_GAP = 8;
const DOTS_MAX = 60;

const clean = (n) => Number(n.toFixed(6));

/* Three or four round gridline values that hold min..max. */
function gridTicks(min, max) {
  if (min === max) {
    const pad = Math.max(Math.abs(min) * 0.1, 1);
    min = min >= 0 ? Math.max(0, min - pad) : min - pad;
    max += pad;
  }
  let mag = 10 ** Math.floor(Math.log10((max - min) / 3));
  for (;;) {
    for (const f of [1, 2, 2.5, 5]) {
      const step = f * mag;
      const lo = Math.floor(min / step + 1e-9) * step;
      const count = Math.max(2, Math.ceil((max - lo) / step - 1e-9));
      if (count <= 3) return Array.from({ length: count + 1 }, (_, i) => clean(lo + i * step));
    }
    mag *= 10;
  }
}

const shortDate = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const longDate = (ms) =>
  new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

/**
 * One line over real dates.
 *
 * @param {object} props
 * @param {{ at: string|number|Date, value: number }[]} props.points - chronological
 * @param {(n: number) => string} props.format
 * @param {string} props.label - what the line is, for assistive tech
 */
export function LineHistoryChart({ points, format, label, height: H = 180 }) {
  const hostRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    setWidth(host.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  const data = (Array.isArray(points) ? points : []).map((p) => ({
    at: new Date(p.at).getTime(),
    value: Number(p.value),
  }));
  if (data.length === 0) return <p className="muted small">not enough data</p>;

  const n = data.length;
  const last = data[n - 1];
  const values = data.map((p) => p.value);
  const ticks = gridTicks(Math.min(...values), Math.max(...values));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const left = Math.ceil(Math.max(...ticks.map((t) => format(t).length)) * CHAR_W) + 8;
  const plotW = Math.max(1, width - left - PAD_RIGHT);
  const t0 = data[0].at;
  const span = last.at - t0;
  const x = data.map((p, i) =>
    n === 1 ? left + plotW / 2 : left + (span > 0 ? (p.at - t0) / span : i / (n - 1)) * plotW
  );
  const yOf = (v) => PAD_TOP + (1 - (v - lo) / (hi - lo)) * (H - PAD_TOP - PAD_BOTTOM);
  const y = data.map((p) => yOf(p.value));
  const dots = n <= DOTS_MAX && x.every((v, i) => i === 0 || v - x[i - 1] >= DOT_GAP);
  const shown = active != null && active < n ? active : null;

  function nearest(clientX) {
    const at = clientX - hostRef.current.getBoundingClientRect().left;
    let best = 0;
    for (let i = 1; i < n; i += 1) if (Math.abs(x[i] - at) < Math.abs(x[best] - at)) best = i;
    setActive(best);
  }

  function onKeyDown(e) {
    const from = shown ?? n - 1;
    let next = null;
    if (e.key === "ArrowLeft") next = shown == null ? from : Math.max(0, from - 1);
    else if (e.key === "ArrowRight") next = shown == null ? from : Math.min(n - 1, from + 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") setActive(null);
    if (next == null) return;
    e.preventDefault();
    setActive(next);
  }

  const summary =
    n === 1
      ? `${label}: ${format(last.value)} on ${longDate(last.at)}`
      : `${label}: ${n} points, ${format(data[0].value)} on ${longDate(t0)} to ${format(last.value)} on ${longDate(last.at)}. Arrow keys read each point.`;

  return (
    <div
      ref={hostRef}
      className="line-history"
      tabIndex={0}
      role="group"
      aria-label={summary}
      onKeyDown={onKeyDown}
      onBlur={() => setActive(null)}
      onPointerMove={(e) => nearest(e.clientX)}
      onPointerDown={(e) => nearest(e.clientX)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setActive(null);
      }}
    >
      {width > 0 ? (
        <svg width={width} height={H} aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <line className="line-history__grid" x1={left} x2={width - PAD_RIGHT} y1={yOf(t)} y2={yOf(t)} />
              <text className="line-history__axis" x={left - 8} y={yOf(t) + 4} textAnchor="end">
                {format(t)}
              </text>
            </g>
          ))}
          {n > 1 ? (
            <>
              <text className="line-history__axis" x={left} y={H - 6}>
                {shortDate(t0)}
              </text>
              <text className="line-history__axis" x={width - PAD_RIGHT} y={H - 6} textAnchor="end">
                {shortDate(last.at)}
              </text>
              <polyline className="line-history__line" points={x.map((v, i) => `${v},${y[i]}`).join(" ")} />
            </>
          ) : (
            <text className="line-history__axis" x={x[0]} y={H - 6} textAnchor="middle">
              {shortDate(t0)}
            </text>
          )}
          {shown != null ? (
            <line className="line-history__cross" x1={x[shown]} x2={x[shown]} y1={PAD_TOP} y2={H - PAD_BOTTOM} />
          ) : null}
          {dots
            ? x.slice(0, -1).map((v, i) => <circle key={i} className="line-history__dot" cx={v} cy={y[i]} r="3" />)
            : null}
          <circle className="line-history__dot" cx={x[n - 1]} cy={y[n - 1]} r="3.5" />
          <circle className="line-history__ring" cx={x[n - 1]} cy={y[n - 1]} r="7" />
          {shown != null ? (
            <circle className="line-history__dot" cx={x[shown]} cy={y[shown]} r="4.5" />
          ) : null}
          <text className="line-history__value" x={x[n - 1]} y={y[n - 1] - 10} textAnchor={n === 1 ? "middle" : "end"}>
            {format(last.value)}
          </text>
        </svg>
      ) : null}
      {shown != null ? (
        <div
          className="line-history__tip"
          style={{ left: Math.min(Math.max(x[shown], 60), Math.max(60, width - 60)) }}
        >
          <b>{format(data[shown].value)}</b> {longDate(data[shown].at)}
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {shown != null ? `${format(data[shown].value)}, ${longDate(data[shown].at)}` : ""}
      </span>
    </div>
  );
}
