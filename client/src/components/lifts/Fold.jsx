import { useState } from "react";
import { Reveal } from "../motion/Reveal.jsx";

/** One closed line that already gives the answer; tap for the rest. */
export function Fold({ title, value, open: first = false, children }) {
  const [open, setOpen] = useState(first);
  return (
    <section className={`fold${open ? " is-open" : ""}`}>
      <button type="button" className="fold__head" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{title}</span>
        <span className="fold__value">{value}</span>
        <i className="wk-chev" aria-hidden="true" />
      </button>
      <Reveal open={open}>
        <div className="fold__body">{children}</div>
      </Reveal>
    </section>
  );
}
