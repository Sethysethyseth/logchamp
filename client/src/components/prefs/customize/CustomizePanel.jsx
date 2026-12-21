import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { resetLayoutScreen, useLayout } from "../../../lib/layoutPref.js";
import { EyeIcon, GripIcon, MinusIcon, PlusIcon } from "./icons.jsx";
import { AnalyticsCustomizeCanvas } from "./AnalyticsCustomizeCanvas.jsx";
import { HomeMap } from "../../home/HomeMap.jsx";
import { PreviewOverlay } from "./PreviewOverlay.jsx";

/**
 * Customize tab: Home | Analytics switch. Home is arranged on Home itself,
 * so that side only points there. Analytics keeps the hint, editor canvas
 * and sticky dock. Prototype: phone.src.html ~296-300.
 */
export function CustomizePanel() {
  const layout = useLayout();
  const navigate = useNavigate();
  const [czScreen, setCzScreen] = useState("home");
  const [aView, setAView] = useState("muscles");
  const [preview, setPreview] = useState(false);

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
            aria-selected={czScreen === id}
            onClick={() => setCzScreen(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {czScreen === "home" ? (
        <div className="home-map-panel">
          <HomeMap rows={layout.home} named />
          <p className="muted small home-map-panel__copy">
            Your Home right now. Move, pair or hide cards right on the page.
          </p>
          <button type="button" className="btn btn-secondary" onClick={() => navigate("/", { state: { editHome: true } })}>
            Edit Home
          </button>
        </div>
      ) : (
        <>
          <p className="cz-hint">
            <span>
              <span className="cz-tg">
                <MinusIcon />
              </span>
              hide
            </span>
            <span>
              <span className="cz-tg cz-hint-plus">
                <PlusIcon />
              </span>
              show
            </span>
            <span>
              <span className="cz-grip">
                <GripIcon />
              </span>
              hold or drag to move
            </span>
          </p>

          <div className="cz-canvas">
            <AnalyticsCustomizeCanvas
              analytics={layout.analytics}
              aView={aView}
              onViewChange={setAView}
            />
          </div>

          <div className="cz-dock">
            <button
              type="button"
              className="cz-reset"
              onClick={() => resetLayoutScreen("analytics")}
            >
              Reset
            </button>
            <button type="button" className="cz-preview" onClick={() => setPreview(true)}>
              <EyeIcon />
              Preview Analytics
            </button>
          </div>

          {preview ? (
            <PreviewOverlay onClose={() => setPreview(false)} />
          ) : null}
        </>
      )}
    </div>
  );
}
