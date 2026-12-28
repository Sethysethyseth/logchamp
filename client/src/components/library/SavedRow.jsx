import { useState } from "react";
import { Reveal } from "../motion/Reveal.jsx";

/** One saved thing: its name and a line about it. Tap for what you can do with it. `keep` holds it open. */
export function SavedRow({ name, line, tag = null, keep = false, children }) {
  const [open, setOpen] = useState(false);
  const shown = open || keep;
  return (
    <li>
      <button type="button" className="li-row li-row--plain" aria-expanded={shown} onClick={() => setOpen(!shown)}>
        <span className="li-row__main">
          <b>{name}</b>
          <span>{line}</span>
        </span>
        {tag ? <em className="sv-tag">{tag}</em> : null}
        <i className="wk-chev" aria-hidden="true" />
      </button>
      <Reveal open={shown}>{children}</Reveal>
    </li>
  );
}
