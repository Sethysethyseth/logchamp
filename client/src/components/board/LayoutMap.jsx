import { toLines } from "../../lib/homeBoard.js";
import { ANALYTICS_TOP_SECTIONS, ANALYTICS_VIEW_SECTIONS, HOME_SECTIONS } from "../../lib/screenLayout.js";
import "../../styles/layout-map.css";

const NAME = Object.fromEntries(
  [...HOME_SECTIONS, ...ANALYTICS_TOP_SECTIONS, ...Object.values(ANALYTICS_VIEW_SECTIONS).flat()].map((s) => [
    s.id,
    s.label,
  ])
);

/**
 * A page's layout in miniature: a wide bar per card, two halves for a pair.
 * Follows the saved rows, so it is always this person's own page. `accent`
 * is the card drawn in the accent color. `named` draws it large, with the
 * card names.
 */
export function LayoutMap({ rows, accent = "start", named = false }) {
  return (
    <span className={`home-map${named ? " home-map--named" : ""}`} aria-hidden="true">
      {toLines(rows).map((line) => (
        <span key={line.join()} className="home-map__line">
          {line.map((id) => (
            <span key={id} className={`home-map__card${id === accent ? " home-map__card--start" : ""}`}>
              {named ? NAME[id] : null}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
