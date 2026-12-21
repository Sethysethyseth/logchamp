import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLayout } from "../../../lib/layoutPref.js";
import { ANALYTICS_VIEW_KEYS, ANALYTICS_VIEW_LABELS } from "../../../lib/screenLayout.js";
import { LayoutMap } from "../../board/LayoutMap.jsx";

/**
 * Customize tab: each page as it is laid out now, and the way to edit it.
 * The editing itself happens on the page (components/board/).
 */
export function CustomizePanel() {
  const { home, analytics } = useLayout();
  const navigate = useNavigate();
  const [screen, setScreen] = useState("home");
  const edit = (to) => navigate(to, { state: { editLayout: true } });

  return (
    <div className="ap-panel" role="tabpanel" aria-label="Customize">
      <div className="cz-switch" role="tablist" aria-label="Screen">
        {[
          ["home", "Home"],
          ["analytics", "Analytics"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={screen === id}
            onClick={() => setScreen(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {screen === "home" ? (
        <div className="home-map-panel">
          <LayoutMap rows={home} named />
          <p className="muted small home-map-panel__copy">
            Your Home right now. Move, pair or hide cards right on the page.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => edit("/")}>
            Edit Home
          </button>
        </div>
      ) : (
        <div className="home-map-panel">
          <LayoutMap rows={analytics.top} accent={null} named />
          {ANALYTICS_VIEW_KEYS.map((key) => (
            <div key={key} className="home-map-panel__view">
              <span className="muted small">{ANALYTICS_VIEW_LABELS[key]}</span>
              {analytics.views[key].some((r) => r.on) ? (
                <LayoutMap rows={analytics.views[key]} accent={null} named />
              ) : (
                <span className="muted small">Hidden</span>
              )}
            </div>
          ))}
          <p className="muted small home-map-panel__copy">
            Your Analytics right now. Move or hide cards right on the page.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => edit("/analytics")}>
            Edit Analytics
          </button>
        </div>
      )}
    </div>
  );
}
