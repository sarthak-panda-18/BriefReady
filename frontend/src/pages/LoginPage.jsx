import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { AnimatedText } from '../components/ui/AnimatedText.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import PasswordInput from '../components/ui/PasswordInput.jsx';
import { ShieldIcon } from '../components/Icons.jsx';
import { useTheme } from '../hooks/useTheme.js';

function LoginPage() {
  const { user, loading, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const loggedInUser = await login({ email, password });
      navigate(getHomePathForRole(loggedInUser?.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-split br-login-split">
      {/* Left Brand Showcase */}
      <section className="auth-showcase br-login-showcase" aria-hidden="true">
        <div className="br-login-grid-bg" />
        <div className="br-login-glow" />

        <div className="showcase-top br-login-layer">
          <Link to="/home" style={{ textDecoration: 'none' }}>
            <BrandLogo variant="inline" />
          </Link>
        </div>

        <div className="showcase-body br-login-layer">
          <span className="br-login-pill">
            <span className="br-login-pill-dot" />
            AI-verified project briefs
          </span>

          <h2 className="display-headline br-login-headline">
            Turn messy messages into <em>crystal-clear</em> briefs.
          </h2>

          <p className="showcase-copy br-login-copy">
            Scope every detail upfront, connect with vetted talent or rising newbies, and track every milestone in one workspace.
          </p>

          <div className="preview-stack br-login-stack">
            <motion.div
              className="preview-card br-login-preview is-confirmed"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
            >
              <div className="preview-row">
                <span>Menu &amp; Home pages</span>
                <span className="badge badge-confirmed">Confirmed</span>
              </div>
              <small>&ldquo;I need Home, About, Payment and Login&rdquo;</small>
            </motion.div>

            <motion.div
              className="preview-card offset br-login-preview is-unclear"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16 }}
            >
              <div className="preview-row">
                <span>Payment method</span>
                <span className="badge badge-unclear">Unclear</span>
              </div>
              <small>Which provider? Stripe, UPI, or card?</small>
            </motion.div>

            <motion.div
              className="preview-card br-login-preview is-missing"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.24 }}
            >
              <div className="preview-row">
                <span>Deadline &amp; timeline</span>
                <span className="badge badge-missing">Missing</span>
              </div>
              <small>When should the project go live?</small>
            </motion.div>
          </div>
        </div>

        <div className="showcase-foot br-login-layer br-login-foot">
          <div className="br-login-metrics">
            <div>
              <strong>9 Slots</strong>
              <span>Verified scope</span>
            </div>
            <div>
              <strong>18+</strong>
              <span>Currencies</span>
            </div>
            <div>
              <strong>3-Strike</strong>
              <span>Trust policy</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Auth Panel */}
      <main className="auth-panel br-login-panel">
        <div className="br-login-topbar">
          <Link to="/home" className="br-login-back">
            ← Back to home
          </Link>
          <SkyThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>

        <div className="auth-card-wrap br-login-card-wrap">
          <div className="auth-mobile-brand">
            <Link to="/home" style={{ textDecoration: 'none' }}>
              <BrandLogo variant="inline" />
            </Link>
          </div>

          <motion.form
            className="auth-form br-login-card"
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="auth-heading br-login-card-head">
              <h1>
                <AnimatedText
                  text="Welcome back."
                  minWeight={320}
                  maxWeight={800}
                  animationDuration={2.2}
                  delayMultiplier={0.1}
                />
              </h1>
              <p className="muted">Sign in to your client or freelancer workspace.</p>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                <ShieldIcon className="alert-icon" />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@studio.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <PasswordInput
              id="login-password"
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              showStrength={false}
            />

            <button className="btn btn-primary btn-lg br-login-submit" type="submit" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Log in'}
            </button>

            <div className="or-divider"><span>or</span></div>

            <button
              className="btn btn-secondary btn-lg"
              type="button"
              onClick={() => navigate('/review')}
            >
              Try without login
            </button>

            <p className="form-footer">
              New to BriefReady? <Link to="/register">Create an account</Link>
            </p>
          </motion.form>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
