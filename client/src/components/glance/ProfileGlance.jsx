import { Link } from "react-router-dom";
import { pullUpPage } from "../../lib/glance.js";

const TILES = [
  { to: "/profile/training", title: "Training", note: "Units, rest timer" },
  { to: "/profile/appearance", title: "Appearance", note: "Look and color" },
  { to: "/profile/layout", title: "Layout", note: "Home and Analytics" },
];

/** Under the arena on Profile: the settings you come for, and your workouts toward the next banner. */
export function ProfileGlance({ workouts, milestone }) {
  return (
    <>
      <p className="glance__line glance__split">
        <span>
          <b className="glance__num" data-g="workouts">
            {workouts}
          </b>{" "}
          <span data-x="">{workouts === 1 ? "workout" : "workouts"}</span>
        </span>
        <span data-x="">{milestone && milestone.at > 1 ? `${milestone.left} to the ${milestone.at} banner` : ""}</span>
      </p>
      <div className="glance__tiles">
        {TILES.map((t) => (
          <Link key={t.to} className="glance__box" to={t.to}>
            <i className="glance__edge" data-x="" aria-hidden="true" />
            <b data-g={t.to}>{t.title}</b>
            <span className="glance__note" data-x="">
              {t.note}
            </span>
          </Link>
        ))}
        <button type="button" className="glance__box" onClick={pullUpPage}>
          <i className="glance__edge" data-x="" aria-hidden="true" />
          <b data-x="">All settings</b>
          <span className="glance__note" data-x="">
            Account, AI, help
          </span>
        </button>
      </div>
    </>
  );
}
