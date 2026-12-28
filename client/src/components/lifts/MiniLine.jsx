const W = 100;
const H = 40;

const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

/** A row's small graph: `line` solid, `plan` dashed behind it. Both are [{ x, y }] in their own units. */
export function MiniLine({ line, plan = [] }) {
  const all = [...line, ...plan];
  if (line.length < 2 && plan.length < 2) return <span className="ml-line" data-vt="graph" aria-hidden="true" />;
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const put = (p) => ({
    x: x1 > x0 ? 3 + ((p.x - x0) / (x1 - x0)) * (W - 6) : W / 2,
    y: y1 > y0 ? H - 5 - ((p.y - y0) / (y1 - y0)) * (H - 10) : H / 2,
  });
  const did = line.map(put);
  const end = did[did.length - 1];
  return (
    <span className="ml-line" data-vt="graph" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        {plan.length > 1 ? <path className="ml-line__plan" d={path(plan.map(put))} /> : null}
        {did.length > 1 ? <path className="ml-line__did" d={path(did)} /> : null}
        {end ? <path className="ml-line__end" d={`M${end.x} ${end.y}h0.01`} /> : null}
      </svg>
    </span>
  );
}
