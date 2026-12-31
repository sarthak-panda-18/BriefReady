import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import PasswordInput from '../components/ui/PasswordInput.jsx';
import { useTheme } from '../hooks/useTheme.js';

function RegisterPage() {
  const { user, loading, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [role, setRole] = useState('client');
  const [name, setName] = useState('');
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

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);

    try {
      const createdUser = await register({ name, email, password, role });
      navigate(getHomePathForRole(createdUser?.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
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
            Hire smarter. Scope <em>every detail</em> upfront.
          </h2>
          <p className="showcase-copy">
            Choose your fields, discover experienced pros and rising newbies (&lt;3 works), and track every milestone and counter-offer.
          </p>
          <div className="showcase-metrics">
            <div>
              <strong>8</strong>
              <span>Specialty fields</span>
            </div>
            <div>
              <strong>12+</strong>
              <span>Vetted talent</span>
            </div>
            <div>
              <strong>3</strong>
              <span>Strike protection</span>
            </div>
          </div>
        </div>
        <div className="showcase-foot">
          <span>Free client workspace · No credit card required</span>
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
                <h1>Create account</h1>
                <p className="muted">
                  {role === 'freelancer'
                    ? 'Discover structured briefs, send proposals, and manage projects.'
                    : 'Start organizing your client requests in seconds.'}
                </p>
              </div>
              <SkyThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>

            <div className="field">
              <span className="field-label-text">Account type</span>
              <div className="segmented-toggle role-toggle" role="radiogroup" aria-label="Account type">
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'client'}
                  className={`seg-btn ${role === 'client' ? 'active' : ''}`}
                  onClick={() => setRole('client')}
                >
                  Client
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={role === 'freelancer'}
                  className={`seg-btn ${role === 'freelancer' ? 'active' : ''}`}
                  onClick={() => setRole('freelancer')}
                >
                  Freelancer
                </button>
              </div>
            </div>

            {error && (
              <p className="alert alert-error" role="alert">
                {error}
              </p>
            )}

            <div className="field">
              <label htmlFor="register-name">Full name</label>
              <input
                id="register-name"
                type="text"
                autoComplete="off"
                placeholder="Alex Morgan"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                type="email"
                autoComplete="off"
                placeholder="you@studio.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <PasswordInput
              id="register-password"
              label="New password"
              autoComplete="new-password"
              placeholder="Type a password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              showStrength={true}
            />

            <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
              {submitting
                ? 'Creating account...'
                : `Create ${role === 'freelancer' ? 'freelancer' : 'client'} account`}
            </button>

            <p className="form-footer">
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

export default RegisterPage;
