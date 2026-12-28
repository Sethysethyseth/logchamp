/** What one week says, over its graph. `bits`: [[label, value]]; one without a value is left out. */
export function Said({ week, bits }) {
  return (
    <p className="bv-said" aria-live="polite">
      <b>{week}</b>
      {bits
        .filter((b) => b[1] != null)
        .map(([k, v]) => (
          <span key={k}>
            {k} <em>{v}</em>
          </span>
        ))}
    </p>
  );
}
