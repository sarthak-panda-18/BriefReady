import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
    <div className="auth-split">
      <section className="auth-showcase" aria-hidden="true">
        <div className="showcase-top">
          <BrandLogo variant="inline" />
        </div>
        <div className="showcase-body">
          <h2 className="display-headline">
            Turn messy messages into <em>crystal-clear</em> briefs.
          </h2>
          <p className="showcase-copy">
            Find vetted freelancers and rising newbies, track negotiations in real time, and flag every unclear detail before work begins.
          </p>
          <div className="preview-stack">
            <div className="preview-card">
              <div className="preview-row">
                <span>Menu &amp; Home pages</span>
                <span className="badge badge-confirmed">Confirmed</span>
              </div>
              <small>&ldquo;I need Home, About, Payment and Login&rdquo;</small>
            </div>
            <div className="preview-card offset">
              <div className="preview-row">
                <span>Payment method</span>
                <span className="badge badge-unclear">Unclear</span>
              </div>
              <small>Which provider? Stripe, UPI, or card?</small>
            </div>
            <div className="preview-card">
              <div className="preview-row">
                <span>Deadline &amp; timeline</span>
                <span className="badge badge-missing">Missing</span>
              </div>
              <small>When should the project go live?</small>
            </div>
          </div>
        </div>
        <div className="showcase-foot">
          <span>Verified quotes · 3-strike trust policy · Zero fluff</span>
        </div>
      </section>

      <main className="auth-panel">
        <div className="auth-card-wrap">
          <div className="auth-mobile-brand">
            <BrandLogo variant="inline" />
          </div>

          <form className="auth-form" autoComplete="off" onSubmit={handleSubmit}>
            <div className="auth-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <h1>
                  <AnimatedText
                    text="Welcome back."
                    minWeight={320}
                    maxWeight={800}
                    animationDuration={2.2}
                    delayMultiplier={0.1}
                  />
                </h1>
                <p className="muted">Log in to your client or freelancer workspace.</p>
              </div>
              <SkyThemeToggle theme={theme} onToggle={toggleTheme} />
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
                autoComplete="off"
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

            <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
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
          </form>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
