import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import BrandLogo from '../components/BrandLogo.jsx';
import { AnimatedText } from '../components/ui/AnimatedText.jsx';
import {
  ActivityIcon,
  ArrowRightIcon,
  FileTextIcon,
  MoonIcon,
  SunIcon,
  UsersIcon,
} from '../components/Icons.jsx';
import { useTheme } from '../hooks/useTheme.js';

const FEATURES = [
  {
    icon: FileTextIcon,
    title: 'Clear briefs',
    desc: 'Confirmed, unclear, or missing — backed by exact quotes.',
  },
  {
    icon: UsersIcon,
    title: 'Talent search',
    desc: 'Filter by past work, rating, and rising newbies.',
  },
  {
    icon: ActivityIcon,
    title: 'Live tracking',
    desc: 'Stages, budgets, and negotiation in one view.',
  },
];

function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing">
      <header className="landing-nav">
        <BrandLogo variant="inline" />
        <div className="actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <Link className="btn btn-ghost btn-sm" to="/login">
            Log in
          </Link>
          <Link className="btn btn-primary btn-sm" to="/register">
            Get started
          </Link>
        </div>
      </header>

      <main className="landing-main">
        <motion.section
          className="landing-hero"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="landing-title">
            <AnimatedText
              text="BriefReady."
              minWeight={220}
              maxWeight={800}
              animationDuration={1.8}
              delayMultiplier={0.14}
            />
          </h1>
          <p className="landing-subtitle">
            Turn vague client messages into verified scope, find the right freelancer, and track every milestone.
          </p>
          <div className="landing-cta">
            <Link className="btn btn-primary btn-lg" to="/register">
              Start free
              <ArrowRightIcon />
            </Link>
            <Link className="btn btn-secondary btn-lg" to="/review">
              Try without login
            </Link>
          </div>
        </motion.section>

        <motion.section
          className="landing-preview"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="mock-window">
            <div className="mock-bar">
              <span />
              <span />
              <span />
              <small>BriefReady Review</small>
            </div>
            <div className="mock-rows">
              <div className="mock-row">
                <div>
                  <strong>Pages &amp; Structure</strong>
                  <small>&ldquo;I need Home, About, Payment and Login&rdquo;</small>
                </div>
                <span className="badge badge-confirmed">Confirmed</span>
              </div>
              <div className="mock-row">
                <div>
                  <strong>Payment Method</strong>
                  <small>Which provider should be integrated?</small>
                </div>
                <span className="badge badge-unclear">Unclear</span>
              </div>
              <div className="mock-row">
                <div>
                  <strong>Deadline</strong>
                  <small>When should this launch?</small>
                </div>
                <span className="badge badge-missing">Missing</span>
              </div>
            </div>
          </div>
        </motion.section>

        <section className="landing-features">
          {FEATURES.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.title}
                className="landing-feature"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: 0.18 + i * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <span className="feature-icon">
                  <Icon />
                </span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </motion.article>
            );
          })}
        </section>
      </main>
    </div>
  );
}

export default LandingPage;
