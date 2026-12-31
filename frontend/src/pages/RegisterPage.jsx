import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { AnimatedText } from '../components/ui/AnimatedText.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import PasswordInput from '../components/ui/PasswordInput.jsx';
import { CheckIcon, ShieldIcon } from '../components/Icons.jsx';
import { useTheme } from '../hooks/useTheme.js';

const FIELD_OPTIONS = [
  'Web Development',
  'UI/UX Design',
  'Mobile Apps',
  'E-Commerce',
  'AI & Automation',
  'Copywriting & SEO',
  'Video & Motion',
  'Branding & Graphics',
];

const CLIENT_FILTER_OPTIONS = [
  'Top rated (4.5★+)',
  'Verified pros (3+ works)',
  'Rising newbies (<3 works)',
  'Budget-friendly',
  'Fast turnaround',
];

const CLIENT_WORKFLOW_OPTIONS = [
  { value: 'fixed', label: 'Fixed-price milestones', desc: 'Clear Scope v1 deliverables & staged payouts' },
  { value: 'hourly', label: 'Hourly & flexible', desc: 'Pay for time on evolving briefs' },
  { value: 'retainer', label: 'Long-term retainer', desc: 'Dedicated partner month over month' },
  { value: 'sprint', label: 'One-off sprint', desc: 'Fast turnaround for focused tasks' },
];

const FREELANCER_FILTER_OPTIONS = [
  'High budget ($2k+)',
  'Quick sprints (<2 wks)',
  'Long-term projects',
  'Verified clients only',
  'Remote / async',
];

const FREELANCER_LEVEL_OPTIONS = [
  { value: 'newbie', label: 'Rising Newbie', desc: 'Building portfolio (<3 completed works)' },
  { value: 'intermediate', label: 'Intermediate', desc: '1–3 years delivering client projects' },
  { value: 'senior', label: 'Senior', desc: '3–5 years owning end-to-end scope' },
  { value: 'expert', label: 'Expert', desc: '5+ years leading complex builds' },
];

const SLIDE_VARIANTS = {
  enter: (dir) => ({ opacity: 0, x: dir > 0 ? 32 : -32, scale: 0.985 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (dir) => ({ opacity: 0, x: dir > 0 ? -32 : 32, scale: 0.985 }),
};

function RegisterPage() {
  const { user, loading, register, setUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [role, setRole] = useState('client');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Multi-step onboarding state (0 = account info, 1-3 = tailored questions)
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const [selectedFields, setSelectedFields] = useState([]);
  const [preferredFilters, setPreferredFilters] = useState([]);
  const [workStyle, setWorkStyle] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  const TOTAL_STEPS = 4; // Step 0..3
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  function goNext() {
    setError('');
    if (step === 0) {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
    }
    setDirection(1);
    setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
  }

  function goBack() {
    setError('');
    setDirection(-1);
    setStep((s) => Math.max(0, s - 1));
  }

  function toggleMulti(list, setList, value) {
    setList((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  }

  async function finishRegistration() {
    setError('');
    setSubmitting(true);

    try {
      const createdUser = await register({ name, email, password, role });

      // Persist selected fields for clients straight to MongoDB preferences
      if (role === 'client' && selectedFields.length > 0) {
        try {
          const prefRes = await fetch('/api/auth/preferences', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ preferredFields: selectedFields }),
          });
          const prefData = await prefRes.json().catch(() => ({}));
          if (prefRes.ok && prefData.user) {
            setUser(prefData.user);
          }
        } catch {
          // non-blocking
        }
      }

      // Store onboarding filter/workflow preferences for personalization
      try {
        localStorage.setItem(
          `br_onboarding_prefs_${email.trim().toLowerCase()}`,
          JSON.stringify({
            role,
            fields: selectedFields,
            filters: preferredFilters,
            workStyle,
            completedAt: new Date().toISOString(),
          })
        );
      } catch {
        // ignore storage quota errors
      }

      navigate(getHomePathForRole(createdUser?.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    if (step < TOTAL_STEPS - 1) {
      goNext();
    } else {
      finishRegistration();
    }
  }

  const isClient = role === 'client';
  const filterChoices = isClient ? CLIENT_FILTER_OPTIONS : FREELANCER_FILTER_OPTIONS;
  const styleChoices = isClient ? CLIENT_WORKFLOW_OPTIONS : FREELANCER_LEVEL_OPTIONS;

  return (
    <div className="auth-split br-login-split">
      {/* Left Brand Showcase — identical layout & animations as LoginPage */}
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
            Personalized setup · {step + 1} / {TOTAL_STEPS}
          </span>

          <h2 className="display-headline br-login-headline">
            Hire smarter. Scope <em>every detail</em> upfront.
          </h2>

          <p className="showcase-copy br-login-copy">
            Answer a few quick questions so BriefReady tailors your filters, recommended briefs, and workspace right from day one.
          </p>

          <div className="preview-stack br-login-stack">
            <motion.div
              className="preview-card br-login-preview is-confirmed"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
            >
              <div className="preview-row">
                <span>Client Portal</span>
                <span className="badge badge-confirmed">Ready</span>
              </div>
              <small>Create 9-slot briefs, compare talent, and track deliverables.</small>
            </motion.div>

            <motion.div
              className="preview-card offset br-login-preview is-unclear"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16 }}
            >
              <div className="preview-row">
                <span>Freelancer Hub</span>
                <span className="badge badge-unclear">Ready</span>
              </div>
              <small>Project-centric Kanban, AI chat, negotiations, and reviews.</small>
            </motion.div>
          </div>
        </div>

        <div className="showcase-foot br-login-layer br-login-foot">
          <div className="br-login-metrics">
            <div>
              <strong>8</strong>
              <span>Specialty fields</span>
            </div>
            <div>
              <strong>12+</strong>
              <span>Vetted talent</span>
            </div>
            <div>
              <strong>3-Strike</strong>
              <span>Trust policy</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Auth Panel — animated multi-step card */}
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

          <form className="auth-form br-login-card br-onboard-card" onSubmit={handleFormSubmit}>
            {/* Progress indicator */}
            <div className="br-onboard-progress-wrap">
              <div className="br-onboard-progress-meta">
                <span>
                  Step {step + 1} of {TOTAL_STEPS}
                </span>
                <span>{isClient ? 'Client setup' : 'Freelancer setup'}</span>
              </div>
              <div className="br-onboard-progress-track">
                <motion.div
                  className="br-onboard-progress-fill"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                />
              </div>
            </div>

            {error && (
              <div className="alert alert-error" role="alert">
                <ShieldIcon className="alert-icon" />
                <span>{error}</span>
              </div>
            )}

            <div className="br-onboard-stage">
              <AnimatePresence mode="wait" custom={direction}>
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    custom={direction}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="br-onboard-step"
                  >
                    <div className="auth-heading br-login-card-head">
                      <h1>
                        <AnimatedText
                          text="Create account."
                          minWeight={320}
                          maxWeight={800}
                          animationDuration={2.2}
                          delayMultiplier={0.1}
                        />
                      </h1>
                      <p className="muted">
                        {isClient
                          ? 'Start organizing your client requests in seconds.'
                          : 'Discover structured briefs, send proposals, and manage projects.'}
                      </p>
                    </div>

                    <div className="field">
                      <span className="field-label-text">Account type</span>
                      <div className="segmented-toggle role-toggle" role="radiogroup" aria-label="Account type">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={isClient}
                          className={`seg-btn ${isClient ? 'active' : ''}`}
                          onClick={() => {
                            setRole('client');
                            setPreferredFilters([]);
                            setWorkStyle('');
                          }}
                        >
                          Client
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={!isClient}
                          className={`seg-btn ${!isClient ? 'active' : ''}`}
                          onClick={() => {
                            setRole('freelancer');
                            setPreferredFilters([]);
                            setWorkStyle('');
                          }}
                        >
                          Freelancer
                        </button>
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="register-name">Full name</label>
                      <input
                        id="register-name"
                        type="text"
                        autoComplete="name"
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
                        autoComplete="email"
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
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step-1"
                    custom={direction}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="br-onboard-step"
                  >
                    <div className="auth-heading br-login-card-head">
                      <h1>
                        {isClient
                          ? 'Which fields do you hire for?'
                          : 'Which fields match your skills?'}
                      </h1>
                      <p className="muted">Pick one or more — we&apos;ll tailor your feed right away.</p>
                    </div>

                    <div className="br-onboard-chips">
                      {FIELD_OPTIONS.map((field) => {
                        const selected = selectedFields.includes(field);
                        return (
                          <motion.button
                            key={field}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => toggleMulti(selectedFields, setSelectedFields, field)}
                            className={`br-onboard-chip ${selected ? 'is-selected' : ''}`}
                          >
                            {selected && <CheckIcon width={13} height={13} />}
                            <span>{field}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    custom={direction}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="br-onboard-step"
                  >
                    <div className="auth-heading br-login-card-head">
                      <h1>
                        {isClient
                          ? 'What filters do you prefer?'
                          : 'Which project filters matter most?'}
                      </h1>
                      <p className="muted">
                        {isClient
                          ? 'Select the default talent filters you want ready when browsing.'
                          : 'Choose how you want open projects prioritized in Discover.'}
                      </p>
                    </div>

                    <div className="br-onboard-chips">
                      {filterChoices.map((opt) => {
                        const selected = preferredFilters.includes(opt);
                        return (
                          <motion.button
                            key={opt}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => toggleMulti(preferredFilters, setPreferredFilters, opt)}
                            className={`br-onboard-chip ${selected ? 'is-selected' : ''}`}
                          >
                            {selected && <CheckIcon width={13} height={13} />}
                            <span>{opt}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    custom={direction}
                    variants={SLIDE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="br-onboard-step"
                  >
                    <div className="auth-heading br-login-card-head">
                      <h1>
                        {isClient
                          ? 'How do you like to work?'
                          : 'What is your experience level?'}
                      </h1>
                      <p className="muted">Choose the option that fits you best.</p>
                    </div>

                    <div className="br-onboard-options">
                      {styleChoices.map((opt) => {
                        const active = workStyle === opt.value;
                        return (
                          <motion.button
                            key={opt.value}
                            type="button"
                            whileTap={{ scale: 0.985 }}
                            onClick={() => setWorkStyle(opt.value)}
                            className={`br-onboard-option ${active ? 'is-selected' : ''}`}
                          >
                            <div>
                              <strong>{opt.label}</strong>
                              <small>{opt.desc}</small>
                            </div>
                            <span className={`br-onboard-radio ${active ? 'is-selected' : ''}`}>
                              {active && <CheckIcon width={12} height={12} />}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="br-onboard-actions">
              {step > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={goBack}
                  disabled={submitting}
                >
                  ← Back
                </button>
              )}

              <button
                className="btn btn-primary btn-lg br-onboard-next"
                type="submit"
                disabled={submitting}
              >
                {step < TOTAL_STEPS - 1
                  ? 'Continue →'
                  : submitting
                    ? 'Creating account...'
                    : `Create ${isClient ? 'client' : 'freelancer'} account`}
              </button>
            </div>

            {step > 0 && step < TOTAL_STEPS - 1 && (
              <button
                type="button"
                className="br-onboard-skip"
                onClick={finishRegistration}
                disabled={submitting}
              >
                Skip questions &amp; create account
              </button>
            )}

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
