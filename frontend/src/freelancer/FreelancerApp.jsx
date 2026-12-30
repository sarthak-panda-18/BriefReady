import { useMemo } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { FreelancerAuthProvider } from './context/FreelancerAuthContext.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import DiscoverProjects from './pages/DiscoverProjects.jsx';
import ProjectDetailsPage from './pages/ProjectDetailsPage.jsx';
import MyProposals from './pages/MyProposals.jsx';
import MyProjects from './pages/MyProjects.jsx';
import ClientRequests from './pages/ClientRequests.jsx';
import ProjectWorkspacePage from './pages/ProjectWorkspacePage.jsx';
import AIAssistant from './pages/AIAssistant.jsx';
import NegotiationDetails from './pages/NegotiationDetails.jsx';
import Reviews from './pages/Reviews.jsx';
import Settings from './pages/Settings.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import './freelancer.css';

export default function FreelancerApp() {
  const { user, logout } = useAuth();
  const authValue = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authMode: 'cookie-session',
      getAccessToken: () => null,
      logout,
    }),
    [user, logout]
  );

  return (
    <FreelancerAuthProvider value={authValue}>
      <div className="freelancer-scope min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="profile" element={<Profile />} />
            <Route path="discover" element={<DiscoverProjects />} />
            <Route path="discover/:id" element={<ProjectDetailsPage />} />
            <Route path="my-proposals" element={<MyProposals />} />
            <Route path="client-requests" element={<ClientRequests />} />
            <Route path="my-projects" element={<MyProjects />} />
            <Route path="my-projects/:workspaceId" element={<ProjectWorkspacePage />} />
            <Route path="projects/:workspaceId" element={<ProjectWorkspacePage />} />
            <Route path="ai-assistant" element={<AIAssistant />} />
            <Route path="negotiations/:negotiationId" element={<NegotiationDetails />} />
            <Route path="tasks" element={<Navigate to="/freelancer/my-projects" replace />} />
            <Route path="negotiations" element={<Navigate to="/freelancer/my-projects" replace />} />
            <Route path="deadlines" element={<Navigate to="/freelancer/my-projects" replace />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </div>
    </FreelancerAuthProvider>
  );
}
