import { useEffect, useRef, useState } from "react";
import "../../styles/analytics-lifts.css";

const PAD_TOP = 26;
const PAD_BOTTOM = 24;
const PAD_RIGHT = 10;
const CHAR_W = 6.4;
const DOT_GAP = 8;
const DOTS_MAX = 60;
const WEEK_MS = 7 * 864e5;
const BAR_MAX = 46;
const BAR_TEXT = 15; // room over a bar for its number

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
 * @param {{ end: number, count: number, sets: (number[] | null), drops?: number[] }} [props.weeks] - sets a week as
 *   bars under the line, on the same dates: `count` weeks up to `end`, oldest first. `sets` is
 *   null while it loads, so the line never moves when the bars arrive. `drops` is how many of them
 *   were the lighter steps of drop sets: the paler top of a bar. A point's `text` is what
 *   its tip says in place of the bare value.
 */
export function LineHistoryChart({ points, format, label, height: H = 180, weeks }) {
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
    text: p.text ?? format(p.value),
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
  const t0 = weeks ? weeks.end - weeks.count * WEEK_MS : data[0].at;
  const tEnd = weeks ? weeks.end : last.at;
  const span = tEnd - t0;
  const xAt = (at) => left + Math.min(1, Math.max(0, (at - t0) / span)) * plotW;
  const x = data.map((p, i) =>
    weeks || (n > 1 && span > 0) ? xAt(p.at) : left + (n === 1 ? 0.5 : i / (n - 1)) * plotW
  );
  const strip = weeks ? Math.round(H * 0.26) : 0; // the bars' share of the height
  const plotEnd = H - PAD_BOTTOM - strip;
  const yOf = (v) => PAD_TOP + (1 - (v - lo) / (hi - lo)) * (plotEnd - PAD_TOP);
  const y = data.map((p) => yOf(p.value));
  const dots = n <= DOTS_MAX && x.every((v, i) => i === 0 || v - x[i - 1] >= DOT_GAP);
  const shown = active != null && active < n ? active : null;

  const sets = weeks?.sets ?? [];
  const most = Math.max(1, ...sets);
  const slot = weeks ? plotW / weeks.count : 0;
  const barW = Math.min(BAR_MAX, slot - 4);
  const weekOf = (at) => Math.min(weeks.count - 1, Math.max(0, Math.floor((at - t0) / WEEK_MS)));
  const lit = weeks && shown != null ? weekOf(data[shown].at) : null;
  const dropped = (k) => weeks?.drops?.[k] ?? 0;
  const count = (v, word) => `${v} ${word}${v === 1 ? "" : "s"}`;
  const setsText = (k) =>
    dropped(k) ? `${count(sets[k] - dropped(k), "set")} + ${count(dropped(k), "drop")}` : `${count(sets[k], "set")} that week`;
  const tail = lit != null && sets[lit] > 0 ? `, ${setsText(lit)}` : "";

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

  const barsSummary = sets.length ? ` Sets a week, oldest first: ${sets.join(", ")}.` : "";
  const lineSummary =
    n === 1
      ? `${label}: ${format(last.value)} on ${longDate(last.at)}`
      : `${label}: ${n} points, ${format(data[0].value)} on ${longDate(data[0].at)} to ${format(last.value)} on ${longDate(last.at)}. Arrow keys read each point.`;
  const summary = `${lineSummary}${barsSummary}`;

  return (
    <div
      ref={hostRef}
      className="line-history"
      style={{ height: H }}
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
          {/* The week you are on, lit from top to bottom like a week in Blocks. */}
          {lit != null ? <rect className="line-history__col" x={left + lit * slot} y={PAD_TOP - 8} width={slot} height={H - PAD_BOTTOM - PAD_TOP + 8} /> : null}
          {weeks
            ? Array.from({ length: weeks.count - 1 }, (_, k) => {
                const at = left + (k + 1) * slot;
                return <line key={k} className="line-history__split" x1={at} x2={at} y1={PAD_TOP - 8} y2={H - PAD_BOTTOM} />;
              })
            : null}
          {ticks.map((t) => (
            <g key={t}>
              <line className="line-history__grid" x1={left} x2={width - PAD_RIGHT} y1={yOf(t)} y2={yOf(t)} />
              <text className="line-history__axis" x={left - 8} y={yOf(t) + 4} textAnchor="end">
                {format(t)}
              </text>
            </g>
          ))}
          {sets.map((v, k) => {
            const h = v > 0 ? Math.max(3, (v / most) * (strip - BAR_TEXT - 6)) : 1;
            const mid = left + (k + 0.5) * slot;
            return (
              <g key={k} className={`line-history__week${k === lit ? " is-at" : ""}`} style={{ "--row": k }}>
                <rect x={mid - barW / 2} y={H - PAD_BOTTOM - h} width={barW} height={h} />
                {dropped(k) ? (
                  <rect className="is-drops" x={mid - barW / 2} y={H - PAD_BOTTOM - h} width={barW} height={(h * dropped(k)) / v - 1.5} />
                ) : null}
                {v > 0 ? (
                  <text x={mid} y={H - PAD_BOTTOM - h - 4} textAnchor="middle">
                    {v}
                  </text>
                ) : null}
              </g>
            );
          })}
          {weeks ? (
            <text className="line-history__axis" x={left - 8} y={H - PAD_BOTTOM} textAnchor="end">
              sets
            </text>
          ) : null}
          {n > 1 || weeks ? (
            <>
              <text className="line-history__axis" x={left} y={H - 6}>
                {shortDate(t0)}
              </text>
              <text className="line-history__axis" x={width - PAD_RIGHT} y={H - 6} textAnchor="end">
                {weeks ? "today" : shortDate(last.at)}
              </text>
              <polyline className="line-history__line" points={x.map((v, i) => `${v},${y[i]}`).join(" ")} />
            </>
          ) : (
            <text className="line-history__axis" x={x[0]} y={H - 6} textAnchor="middle">
              {shortDate(t0)}
            </text>
          )}
          {shown != null && !weeks ? (
            <line className="line-history__cross" x1={x[shown]} x2={x[shown]} y1={PAD_TOP} y2={plotEnd} />
          ) : null}
          {dots
            ? x.slice(0, -1).map((v, i) => <circle key={i} className="line-history__dot" cx={v} cy={y[i]} r="3" />)
            : null}
          <circle className="line-history__dot" cx={x[n - 1]} cy={y[n - 1]} r="3.5" />
          <circle className="line-history__ring" cx={x[n - 1]} cy={y[n - 1]} r="7" />
          {shown != null ? (
            <circle className="line-history__dot" cx={x[shown]} cy={y[shown]} r="4.5" />
          ) : null}
          {shown == null ? (
            <text className="line-history__value" x={x[n - 1]} y={y[n - 1] - 10} textAnchor={n === 1 ? "middle" : "end"}>
              {format(last.value)}
            </text>
          ) : null}
        </svg>
      ) : null}
      {shown != null ? (
        <div
          className="line-history__tip"
          /* Centred on its point in the middle, flush with the graph at either end. */
          style={{ left: x[shown], transform: `translateX(${(-100 * x[shown]) / width}%)` }}
        >
          <b>{data[shown].text}</b> {weeks ? shortDate(data[shown].at) : longDate(data[shown].at)}
{tail}
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {shown != null ? `${data[shown].text}, ${longDate(data[shown].at)}${tail}` : ""}
      </span>
    </div>
  );
}
