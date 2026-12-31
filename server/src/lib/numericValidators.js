/**
 * Optional non-negative decimal with a maximum number of fractional digits.
 * Does not round: values with more than maxDecimals fractional digits are rejected.
 *
 * @param {unknown} value
 * @param {{ maxDecimals: number, fieldName: string, allowZero?: boolean }} opts
 * @returns {{ ok: true, value: number | null } | { ok: false, error: string }}
 */
function validateOptionalNonNegDecimal(value, opts) {
  const { maxDecimals, fieldName, allowZero = true } = opts;
  const errMsg = `${fieldName} must be a non-negative number with at most ${maxDecimals} decimal places`;

  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }

  const allowZeroResolved = allowZero !== false;

  if (typeof value === "string") {
    const t = value.trim();
    if (t === "") {
      return { ok: true, value: null };
    }
    if (!/^\d+(\.\d+)?$/.test(t)) {
      return { ok: false, error: errMsg };
    }
    const parts = t.split(".");
    const frac = parts[1] || "";
    if (frac.length > maxDecimals) {
      return { ok: false, error: errMsg };
    }
    const num = Number(t);
    if (!Number.isFinite(num)) {
      return { ok: false, error: errMsg };
    }
    if (num < 0) {
      return { ok: false, error: errMsg };
    }
    if (!allowZeroResolved && num === 0) {
      return { ok: false, error: errMsg };
    }
    return { ok: true, value: num };
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return { ok: false, error: errMsg };
    }
    if (value < 0) {
      return { ok: false, error: errMsg };
    }
    if (!allowZeroResolved && value === 0) {
      return { ok: false, error: errMsg };
    }
    const scaled = Math.round(value * 10 ** maxDecimals);
    const back = scaled / 10 ** maxDecimals;
    if (Math.abs(value - back) > 1e-9 * Math.max(1, Math.abs(value))) {
      return { ok: false, error: errMsg };
    }
    return { ok: true, value: value };
  }

  return { ok: false, error: errMsg };
}

const MAX_DROPS = 10;

/**
 * The lighter steps of a drop set: [{ weight, reps }], reps above zero, weight 0 for bodyweight.
 * An empty list is the same as none. Anything else on a step is dropped.
 *
 * @returns {{ ok: true, value: { weight: number, reps: number }[] | null } | { ok: false, error: string }}
 */
function validateDrops(value) {
  if (value === null || (Array.isArray(value) && value.length === 0)) return { ok: true, value: null };
  if (!Array.isArray(value) || value.length > MAX_DROPS) {
    return { ok: false, error: `drops must be a list of at most ${MAX_DROPS} steps, or null` };
  }
  const steps = [];
  for (const raw of value) {
    const step = {};
    for (const field of ["weight", "reps"]) {
      const parsed = validateOptionalNonNegDecimal(raw?.[field], {
        maxDecimals: 2,
        fieldName: `drops ${field}`,
        allowZero: field === "weight",
      });
      if (!parsed.ok) return parsed;
      if (parsed.value === null) return { ok: false, error: `every drop needs a ${field === "reps" ? "rep count" : "weight"}` };
      step[field] = parsed.value;
    }
    steps.push(step);
  }
  return { ok: true, value: steps };
}

module.exports = {
  validateDrops,
  validateOptionalNonNegDecimal,
};
