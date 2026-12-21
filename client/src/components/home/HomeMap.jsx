import { toLines } from "../../lib/homeBoard.js";
import { HOME_SECTIONS } from "../../lib/screenLayout.js";
import "../../styles/home-map.css";

const NAME = Object.fromEntries(HOME_SECTIONS.map((s) => [s.id, s.label]));

/**
 * Home's layout in miniature: a wide bar per card, two halves for a pair.
 * Follows the saved rows, so it is always this person's own Home. The
 * accent bar is Start a workout. `named` draws it large, with
 * the card names.
 */
export function HomeMap({ rows, named = false }) {
  return (
    <span className={`home-map${named ? " home-map--named" : ""}`} aria-hidden="true">
      {toLines(rows).map((line) => (
        <span key={line.join()} className="home-map__line">
          {line.map((id) => (
            <span key={id} className={`home-map__card${id === "start" ? " home-map__card--start" : ""}`}>
              {named ? NAME[id] : null}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
