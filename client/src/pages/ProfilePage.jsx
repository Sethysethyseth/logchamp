import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useActiveSession } from "../context/ActiveSessionContext.jsx";
import { ApiError } from "../api/http.js";
import { ErrorMessage } from "../components/ErrorMessage.jsx";
import { canReviewFeedback } from "../lib/reviewerEmails.js";
import { isProdEnv, isWhatsNewPreview } from "../lib/appEnv.js";
import { LatestUpdateCard } from "../components/whatsnew/LatestUpdateCard.jsx";
import { LayoutMap } from "../components/board/LayoutMap.jsx";
import sunshine from "../assets/sunshine.webp";
import { LATEST_RELEASE } from "../data/whatsNew.js";
import { useLayout } from "../lib/layoutPref.js";
import { setSunshineHidden, useSunshineHidden } from "../lib/sunshine.js";
import { GlyphIcon } from "../components/GlyphIcon.jsx";
import { countCompleted, countThisWeek, weekStreak } from "../lib/profileStats.js";
import { nextMilestone } from "../lib/glanceFacts.js";
import { GlancePage } from "../components/glance/GlancePage.jsx";
import { ProfileGlance } from "../components/glance/ProfileGlance.jsx";

function getInitials(user) {
  const name = user?.displayName?.trim();
  if (name) {
    const words = name.split(/\s+/).filter(Boolean).slice(0, 2);
    return words.map((w) => w[0]).join("").toUpperCase();
  }
  const email = user?.email?.trim();
  if (email) return email[0].toUpperCase();
  return "?";
}

function formatMemberSince(createdAt) {
  if (!createdAt) return null;
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

function formatStatValue(loading, value, suffix = "") {
  if (loading) return "\u2014";
  return `${value}${suffix}`;
}

function SettingsGroup({ id, title, children }) {
  return (
    <section className="settings-section" aria-labelledby={`profile-${id}-heading`}>
      <h2 id={`profile-${id}-heading`} className="settings-section-heading">
        {title}
      </h2>
      <div className="settings-group">{children}</div>
    </section>
  );
}

function SettingsRow({ to, title, note, extra }) {
  return (
    <Link className="settings-row settings-row--link" to={to}>
      <span className="settings-row__main">
        <span className="settings-row__value">
          {title}
        </span>
        {note ? <span className="muted small">{note}</span> : null}
      </span>
      {extra}
      <span className="settings-row__chevron" aria-hidden="true">
        <GlyphIcon name="chevron" />
      </span>
    </Link>
  );
}

export function ProfilePage() {
  const { currentUser, logout } = useAuth();
  const { sessions, loading: sessionsLoading } = useActiveSession();
  const navigate = useNavigate();
  const layout = useLayout();
  const sunshineHidden = useSunshineHidden(LATEST_RELEASE?.id) && Boolean(LATEST_RELEASE?.hello); // no message, no sunshine to bring back
  const [searchParams] = useSearchParams();
  const whatsNewPreview = isWhatsNewPreview(searchParams.toString());
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState(null);

  const showDevFeedback = canReviewFeedback(currentUser);
  const memberSince = formatMemberSince(currentUser?.createdAt);
  /* Placeholder only on the initial load - the context re-enters loading on
     every 20s background poll, and settled values must not flash to em dashes. */
  const statsPending = sessionsLoading && sessions.length === 0;
  const workoutCount = countCompleted(sessions);
  const thisWeekCount = countThisWeek(sessions);
  const streak = weekStreak(sessions);
  const milestone = nextMilestone(workoutCount);

  async function onLogout() {
    setLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) {
        setError(err);
      }
    } finally {
      setLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <GlancePage
      className="settings-page profile-page profile-hub stack"
      label="Profile at a glance"
      glance={
        error ? null : <ProfileGlance workouts={formatStatValue(statsPending, workoutCount)} milestone={statsPending ? null : milestone} />
      }
    >
      <header className="profile-hub-header">
        <div className="profile-hub-avatar" aria-hidden="true">
          {getInitials(currentUser)}
        </div>
        <div className="profile-hub-identity">
          <h1 className="profile-hub-name settings-page-title">
            {currentUser?.displayName || currentUser?.email}
          </h1>
          {currentUser?.displayName ? (
            <p className="profile-hub-email muted small">{currentUser.email}</p>
          ) : null}
          {memberSince ? (
            <p className="profile-hub-member-since muted small">Member since {memberSince}</p>
          ) : null}
        </div>
      </header>

      <div className="profile-hub-stats" aria-label="Workout stats">
        <div className="card stat-tile">
          <span className="stat-tile-label muted small">Workouts</span>
          <span className="stat-tile-value">
            {formatStatValue(statsPending, workoutCount)}
          </span>
          <span className="stat-tile-sub muted small">finished, all time</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-tile-label muted small">This week</span>
          <span className="stat-tile-value">{formatStatValue(statsPending, thisWeekCount)}</span>
          <span className="stat-tile-sub muted small">since Monday</span>
        </div>
        <div className="card stat-tile">
          <span className="stat-tile-label muted small">Week streak</span>
          <span className="stat-tile-value">{statsPending ? "\u2014" : `${streak} wk`}</span>
          <span className="stat-tile-sub muted small">consecutive weeks trained</span>
        </div>
      </div>

      {isProdEnv() || whatsNewPreview ? <LatestUpdateCard preview={whatsNewPreview} /> : null}

      <div className="profile-hub-settings">
        <SettingsGroup id="app" title="App">
          <SettingsRow to="/profile/training" title="Training" note="Units, effort, notes, rest timer" />
          <SettingsRow to="/profile/appearance" title="Appearance" note="Arena or Classic, accent color" />
          <SettingsRow
            to="/profile/layout"
            title="Layout"
            note="What's on Home and Analytics"
            extra={
              <span className="settings-row__map">
                <LayoutMap rows={layout.home} />
                <LayoutMap rows={[...layout.analytics.top, ...layout.analytics.views.muscles]} accent="tiles" />
              </span>
            }
          />
        </SettingsGroup>
        <SettingsGroup id="account" title="Account">
          <SettingsRow to="/profile/security" title="Security" />
          <SettingsRow to="/profile/ai" title="AI access" />
        </SettingsGroup>
        <SettingsGroup id="help" title="Help">
          <SettingsRow to="/profile/feedback" title="Send feedback" />
          {sunshineHidden ? (
            <button
              type="button"
              className="settings-row settings-row--link settings-row--picture"
              aria-label="Bring LeBron back"
              onClick={() => setSunshineHidden(LATEST_RELEASE.id, false)}
            >
              <img src={sunshine} alt="" width={164} height={240} draggable={false} />
            </button>
          ) : null}
          {showDevFeedback ? <SettingsRow to="/dev/feedback" title="Dev feedback" /> : null}
        </SettingsGroup>
      </div>

      <ErrorMessage error={error} />

      <footer className="settings-logout-region">
        <button
          type="button"
          className="settings-logout-btn"
          disabled={loggingOut}
          onClick={() => void onLogout()}
        >
          {loggingOut ? "Signing out…" : "Log out"}
        </button>
      </footer>
    </GlancePage>
  );
}
