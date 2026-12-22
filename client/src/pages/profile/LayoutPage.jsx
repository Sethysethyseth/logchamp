import { Link } from "react-router-dom";
import { LayoutMap } from "../../components/board/LayoutMap.jsx";
import { useLayout } from "../../lib/layoutPref.js";
import { ANALYTICS_VIEW_KEYS, ANALYTICS_VIEW_LABELS } from "../../lib/screenLayout.js";

/**
 * Layout: Home and Analytics as they are laid out now, and the way to edit
 * each. The editing itself happens on the page (components/board/).
 */
export function LayoutPage() {
  const { home, analytics } = useLayout();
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

      <section className="settings-section" aria-labelledby="layout-analytics-heading">
        <h2 id="layout-analytics-heading" className="settings-section-heading">
          Analytics
        </h2>
        <div className="home-map-panel">
          <LayoutMap rows={analytics.top} accent={null} named />
          {ANALYTICS_VIEW_KEYS.map((key) => (
            <div key={key} className="home-map-panel__view">
              <span className="muted small">{ANALYTICS_VIEW_LABELS[key]}</span>
              <LayoutMap rows={analytics.views[key]} accent={null} named />
            </div>
          ))}
          <Link className="btn btn-secondary" to="/analytics" state={{ editLayout: true }}>
            Edit Analytics
          </Link>
        </div>
      </section>
    </div>
  );
}
