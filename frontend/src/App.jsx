import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import Lenis from 'lenis';
import { AuthProvider, getHomePathForRole, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import FreelancerApp from './freelancer/FreelancerApp.jsx';

function HomeRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  const forceLanding = new URLSearchParams(location.search).get('landing') === '1';

  // Render LandingPage immediately at 0ms — never block the starting animation
  // behind the Render backend /api/auth/me cold-start check.
  if (!loading && user && !forceLanding) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return <LandingPage />;
}

function AnimatedRoutes({ onReplayIntro }) {
  const location = useLocation();

  const routeKey = location.pathname.startsWith('/freelancer')
    ? '/freelancer'
    : location.pathname;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeKey}
        className="route-transition-wrap"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/home" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['client']}>
                <DashboardPage onReplayIntro={onReplayIntro} />
              </ProtectedRoute>
            }
          />
          <Route path="/review" element={<ReviewPage />} />
          <Route
            path="/freelancer/*"
            element={
              <ProtectedRoute allowedRoles={['freelancer']}>
                <FreelancerApp />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function App() {
  const [showIntro, setShowIntro] = useState(() => {
    const p = window.location.pathname;
    return p !== '/' && p !== '/home';
  });
  const handleIntroDone = useCallback(() => setShowIntro(false), []);
  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setShowIntro(true);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.09,
      smoothWheel: true,
    });

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <AuthProvider>
      <AnimatePresence>
        {showIntro && (
          <BrandLogo key="br-intro" variant="intro" onDone={handleIntroDone} />
        )}
      </AnimatePresence>
      <div className="app-reveal-shell">
        <BrowserRouter>
          <AnimatedRoutes onReplayIntro={handleReplayIntro} />
        </BrowserRouter>
      </div>
    </AuthProvider>
  );
}

export default App;
