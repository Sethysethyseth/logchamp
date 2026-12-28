import { useState } from "react";
import { GearIcon } from "../analytics/GearIcon.jsx";
import { Reveal } from "../motion/Reveal.jsx";
import { MiniLine } from "./MiniLine.jsx";

/** One lift in a list: its gear, where it is, its graph, one number. */
function LiftRow({ r, index, onOpen }) {
  return (
    <li style={{ "--row": index }}>
      <button type="button" className="li-row li-row--graph" data-lift={r.id} onClick={(e) => onOpen(r.id, e.currentTarget)}>
        <span className="li-row__gear" data-vt="gear">
          <GearIcon name={r.name} weight={r.weight} />
        </span>
        <span className="li-row__main">
          <b data-vt="name">{r.name}</b>
          <span data-vt="top">{r.sub}</span>
        </span>
        <MiniLine line={r.line} plan={r.plan} />
        <span className="li-row__num" data-vt="gain">
          {r.num ?? <i className="li-row__flat">same</i>}
          {r.tag ? <em>{r.tag}</em> : null}
        </span>
      </button>
    </li>
  );
}

/**
 * A named handful of lifts; the rest slide out of "more".
 * `rows`: [{ id, name, weight, sub, line, plan?, num, tag? }].
 */
export function LiftGroup({ title, rows, first = 5, onOpen }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return null;
  const rest = rows.slice(first);
  const list = (some) => (
    <ul>
      {some.map((r, i) => (
        <LiftRow key={r.id} r={r} index={i} onOpen={onOpen} />
      ))}
    </ul>
  );
  return (
    <section className="li-group">
      <h2>
        {title} <span>{rows.length}</span>
      </h2>
      {list(rows.slice(0, first))}
      {rest.length ? (
        <>
          <Reveal open={all}>{list(rest)}</Reveal>
          <button type="button" className="li-more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
            {all ? "Show fewer" : `${rest.length} more`}
          </button>
        </>
      ) : null}
    </section>
  );
}
