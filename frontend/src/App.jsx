import { useEffect, useState } from 'react';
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

  if (loading) {
    return (
      <main className="page">
        <p className="muted">Loading...</p>
      </main>
    );
  }

  return user ? <Navigate to={getHomePathForRole(user.role)} replace /> : <LandingPage />;
}

function AnimatedRoutes({ onReplayIntro }) {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        className="route-transition-wrap"
        initial={{ opacity: 0, y: 16, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomeRoute />} />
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
  // Always play the BR -> BriefReady intro first whenever the website opens.
  const [showIntro, setShowIntro] = useState(true);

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
          <BrandLogo
            key="br-intro"
            variant="intro"
            onDone={() => setShowIntro(false)}
          />
        )}
      </AnimatePresence>
      <motion.div
        className="app-reveal-shell"
        initial={false}
        animate={
          showIntro
            ? { opacity: 0.15, scale: 0.965, y: 22, filter: 'blur(6px)' }
            : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
        }
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <BrowserRouter>
          <AnimatedRoutes onReplayIntro={() => setShowIntro(true)} />
        </BrowserRouter>
      </motion.div>
    </AuthProvider>
  );
}

export default App;
