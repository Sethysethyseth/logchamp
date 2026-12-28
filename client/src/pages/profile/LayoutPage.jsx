import { Link } from "react-router-dom";
import { LayoutMap } from "../../components/board/LayoutMap.jsx";
import { useLayout } from "../../lib/layoutPref.js";

/**
 * Layout: Home as it is laid out now, and the way to edit it. The editing itself happens on the page (components/board/).
 */
export function LayoutPage() {
  const { home } = useLayout();
  return (
    <div className="settings-page stack">
      <Link to="/profile" className="settings-page-back">
        &larr; Profile
      </Link>
      <header className="settings-page-header">
        <h1 className="settings-page-title">Layout</h1>
        <p className="muted small">Move or hide cards right on the page. Saved on this device.</p>
      </header>

      <section className="settings-section" aria-labelledby="layout-home-heading">
        <h2 id="layout-home-heading" className="settings-section-heading">
          Home
        </h2>
        <div className="home-map-panel">
          <LayoutMap rows={home} named />
          <Link className="btn btn-secondary" to="/" state={{ editLayout: true }}>
            Edit Home
          </Link>
        </div>
      </section>
    </div>
  );
}
