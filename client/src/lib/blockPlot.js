/** Scale helpers for the block forecast chart. Pure. */

/** The span of every finite value, with air above and below. Never zero wide. */
export function plotRange(values) {
  const nums = values.filter((v) => v != null && Number.isFinite(v));
  if (nums.length === 0) return { min: 0, max: 1 };
  const lo = Math.min(...nums);
  const hi = Math.max(...nums);
  const pad = Math.max((hi - lo) * 0.14, Math.abs(hi) * 0.02, 1);
  return { min: Math.max(0, lo - pad), max: hi + pad };
}

/** Three to six round gridline values inside the range. */
export function niceTicks(min, max) {
  const span = max - min;
  if (!(span > 0)) return [];
  const raw = span / 4;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * base).find((s) => s >= raw) ?? base * 10;
  const ticks = [];
  for (let k = Math.ceil(min / step); k * step <= max; k += 1) ticks.push(Math.round(k * step * 100) / 100);
  return ticks;
}
