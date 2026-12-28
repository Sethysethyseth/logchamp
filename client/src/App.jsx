import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { Layout } from "./components/Layout.jsx";
import { AuthLayout } from "./components/AuthLayout.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";
import { ConnectorLoginPage } from "./pages/ConnectorLoginPage.jsx";
import { BlocksPage } from "./pages/BlocksPage.jsx";
import { PublicTemplatesPage } from "./pages/PublicTemplatesPage.jsx";
import { CreateTemplatePage } from "./pages/CreateTemplatePage.jsx";
import { EditTemplatePage } from "./pages/EditTemplatePage.jsx";
import { EditBlockTemplatePage } from "./pages/EditBlockTemplatePage.jsx";
import { ImportBlockPage } from "./pages/ImportBlockPage.jsx";
import { BlockRunPage } from "./pages/BlockRunPage.jsx";
import { WorkoutsPage } from "./pages/WorkoutsPage.jsx";
import { AnalyticsPage } from "./pages/AnalyticsPage.jsx";
import { SessionDetailPage } from "./pages/SessionDetailPage.jsx";
import { StartLogWorkoutPage } from "./pages/StartLogWorkoutPage.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { AppearancePage } from "./pages/profile/AppearancePage.jsx";
import { LayoutPage } from "./pages/profile/LayoutPage.jsx";
import { TrainingPage } from "./pages/profile/TrainingPage.jsx";
import { SecurityPage } from "./pages/profile/SecurityPage.jsx";
import { AiConnectorPage } from "./pages/profile/AiConnectorPage.jsx";
import { FeedbackPage } from "./pages/profile/FeedbackPage.jsx";
import { WhatsNewPage } from "./pages/profile/WhatsNewPage.jsx";
import { DevFeedbackPage } from "./pages/DevFeedbackPage.jsx";
import { HelloPage } from "./pages/HelloPage.jsx";
import { RouteTransition } from "./components/motion/RouteTransition.jsx";
import { CrownIntroHost } from "./components/motion/CrownIntro.jsx";

function HomeRoute() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (location.pathname === "/" && params.has("external_auth_id")) {
    return <Navigate to={`/connector/login${location.search}`} replace />;
  }
  return (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <>
    <CrownIntroHost />
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/connector/login" element={<ConnectorLoginPage />} />
      </Route>

      <Route element={<Layout />}>
        {/* MX5: the route-transition wrapper sits around the page outlet only -
            Layout's masthead, workout bar and bottom nav are outside it.
            (Children keep their indentation so this diff stays reviewable.) */}
        <Route element={<RouteTransition />}>
        <Route path="/" element={<HomeRoute />} />
        <Route
          path="/templates"
          element={
            <ProtectedRoute>
              <Navigate to="/sessions?show=saved" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/templates/public"
          element={
            <ProtectedRoute>
              <PublicTemplatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-template"
          element={
            <ProtectedRoute>
              <CreateTemplatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/templates/:id/edit"
          element={
            <ProtectedRoute>
              <EditTemplatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/blocks/:id/edit"
          element={
            <ProtectedRoute>
              <EditBlockTemplatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/blocks/import"
          element={
            <ProtectedRoute>
              <ImportBlockPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/blocks/current"
          element={
            <ProtectedRoute>
              <BlockRunPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/blocks"
          element={
            <ProtectedRoute>
              <BlocksPage />
            </ProtectedRoute>
          }
        />
        <Route path="/templates/new" element={<Navigate to="/create-template" replace />} />
        <Route
          path="/log-workout"
          element={
            <ProtectedRoute>
              <StartLogWorkoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/sessions"
          element={
            <ProtectedRoute>
              <WorkoutsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/coach" element={<Navigate to="/profile/ai" replace />} />
        <Route
          path="/sessions/:id"
          element={
            <ProtectedRoute>
              <SessionDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/appearance"
          element={
            <ProtectedRoute>
              <AppearancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/layout"
          element={
            <ProtectedRoute>
              <LayoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/training"
          element={
            <ProtectedRoute>
              <TrainingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/security"
          element={
            <ProtectedRoute>
              <SecurityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/ai"
          element={
            <ProtectedRoute>
              <AiConnectorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/feedback"
          element={
            <ProtectedRoute>
              <FeedbackPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/whats-new"
          element={
            <ProtectedRoute>
              <WhatsNewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hello"
          element={
            <ProtectedRoute>
              <HelloPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dev/feedback"
          element={
            <ProtectedRoute>
              <DevFeedbackPage />
            </ProtectedRoute>
          }
        />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
