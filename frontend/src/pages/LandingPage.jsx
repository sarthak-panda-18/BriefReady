import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import BrandLogo from '../components/BrandLogo.jsx';
import SkyThemeToggle from '../components/ui/SkyThemeToggle.jsx';
import { ShieldIcon } from '../components/Icons.jsx';
import { useTheme } from '../hooks/useTheme.js';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';

const IMPACT_SPRING = { type: 'spring', stiffness: 42, damping: 16, mass: 1.5 };
const UNFOLD_EASE = [0.22, 1, 0.36, 1];

const WORKFLOW_CARDS = [
  {
    id: 'review',
    alt: 'AI Brief Review screen',
    image: '/hero-cards/01-review.png',
    startRotate: -18,
    spatial: { x: -430, y: -165, rotate: -3.5, scale: 1 },
    linear: { x: -375, y: 0, rotate: -4, scale: 0.95 },
    splitLeft: { x: -485, y: -172, rotate: -1.5, scale: 0.9 },
    zIndex: 1,
  },
  {
    id: 'client',
    alt: 'Client Overview dashboard',
    image: '/hero-cards/02-client.png',
    startRotate: 14,
    spatial: { x: -55, y: -185, rotate: -1.8, scale: 1 },
    linear: { x: -225, y: -4, rotate: 1.5, scale: 0.98 },
    splitLeft: { x: -232, y: -158, rotate: 1.2, scale: 0.9 },
    zIndex: 2,
  },
  {
    id: 'workspace',
    alt: 'Client Project Workspace',
    image: '/hero-cards/03-workspace.png',
    startRotate: 20,
    spatial: { x: 405, y: -160, rotate: 3, scale: 1 },
    linear: { x: -75, y: 6, rotate: -2, scale: 1 },
    splitLeft: { x: -492, y: 0, rotate: 1.0, scale: 0.9 },
    zIndex: 3,
  },
  {
    id: 'talent',
    alt: 'Freelancer Directory',
    image: '/hero-cards/04-talent.png',
    startRotate: -15,
    spatial: { x: -420, y: 165, rotate: -2.8, scale: 1 },
    linear: { x: 75, y: -6, rotate: 2.5, scale: 1.01 },
    splitLeft: { x: -228, y: 14, rotate: -1.4, scale: 0.9 },
    zIndex: 4,
  },
  {
    id: 'freelancer',
    alt: 'Freelancer Hub dashboard',
    image: '/hero-cards/05-freelancer.png',
    startRotate: -12,
    spatial: { x: -35, y: 185, rotate: 2, scale: 1 },
    linear: { x: 225, y: 4, rotate: -1.5, scale: 0.98 },
    splitLeft: { x: -482, y: 172, rotate: -1.2, scale: 0.9 },
    zIndex: 5,
  },
  {
    id: 'kanban',
    alt: 'Freelancer Project Kanban Board',
    image: '/hero-cards/06-kanban.png',
    startRotate: 16,
    spatial: { x: 410, y: 158, rotate: -2.2, scale: 1 },
    linear: { x: 375, y: 0, rotate: 3.5, scale: 0.95 },
    splitLeft: { x: -236, y: 186, rotate: 1.4, scale: 0.9 },
    zIndex: 6,
  },
];

const PREVIEW_SLOTS = [
  {
    id: 'pages',
    label: 'Pages & Structure',
    priority: 'High priority',
    status: 'confirmed',
    note: 'Quote: "burger website! Needs a menu page, online ordering"',
  },
  {
    id: 'deadline',
    label: 'Deadline & Timeline',
    priority: 'High priority',
    status: 'confirmed',
    note: 'Quote: "launch by Feb 15"',
  },
  {
    id: 'features',
    label: 'Features & Functionality',
    priority: 'High priority',
    status: 'unclear',
    note: 'Clarify: Is table booking required for Scope v1, and which payment gateway should process online orders?',
  },
  {
    id: 'design',
    label: 'Design & Style',
    priority: 'Medium priority',
    status: 'unclear',
    note: 'Clarify: Do you have existing brand colors, logo files, and menu photography ready?',
  },
  {
    id: 'budget',
    label: 'Budget',
    priority: 'High priority',
    status: 'missing',
    note: 'Ask client: What target budget range and currency (18 supported) should we lock for this build?',
  },
];

const FILTERS = [
  { key: 'all', label: 'All (5)' },
  { key: 'confirmed', label: 'Confirmed (2)' },
  { key: 'unclear', label: 'Unclear (2)' },
  { key: 'missing', label: 'Missing (1)' },
];

const FEATURES = [
  {
    title: 'Clear briefs',
    meta: '9 slots',
    desc: 'Every requirement is tagged Confirmed, Unclear, or Missing with exact client quotes before Scope v1 is approved.',
  },
  {
    title: 'Talent search',
    meta: '8 fields',
    desc: 'Filter vetted specialists by skill-match percentage, 18 currencies, minimum rating, and newcomer availability.',
  },
  {
    title: 'Live tracking',
    meta: 'Dual-role',
    desc: 'Freelancers run Kanban tasks and milestones while clients track read-only progress, locked budgets, and agreements.',
  },
];

function ScrollWorkflowCard({ card, progress }) {
  // Silky smooth 3-beat choreography with zero overlap:
  // Beat 1 (0.04 -> 0.28): Emerge from behind dead-center BriefReady. into Spatial perimeter
  // Beat 2 (0.38 -> 0.56): Converge cleanly into horizontal overlapping Linear deck
  // Beat 3 (0.62 -> 0.80): Slide ALL the way LEFT into a vertical cascade before right panel enters
  const x = useTransform(
    progress,
    [0.04, 0.28, 0.38, 0.56, 0.62, 0.8],
    [0, card.spatial.x, card.spatial.x, card.linear.x, card.linear.x, card.splitLeft.x]
  );
  const y = useTransform(
    progress,
    [0.04, 0.28, 0.38, 0.56, 0.62, 0.8],
    [0, card.spatial.y, card.spatial.y, card.linear.y, card.linear.y, card.splitLeft.y]
  );
  const rotate = useTransform(
    progress,
    [0.04, 0.28, 0.38, 0.56, 0.62, 0.8],
    [card.startRotate, card.spatial.rotate, card.spatial.rotate, card.linear.rotate, card.linear.rotate, card.splitLeft.rotate]
  );
  const scale = useTransform(
    progress,
    [0.04, 0.28, 0.38, 0.56, 0.62, 0.8],
    [0.35, card.spatial.scale, card.spatial.scale, card.linear.scale, card.linear.scale, card.splitLeft.scale]
  );
  const opacity = useTransform(progress, [0.02, 0.14, 0.96], [0, 1, 1]);

  return (
    <motion.div
      className="br-motion-card br-motion-img-card"
      style={{ x, y, rotate, scale, opacity, zIndex: card.zIndex }}
    >
      <img src={card.image} alt={card.alt} loading="eager" draggable="false" />
    </motion.div>
  );
}

function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const dashboardPath = user ? getHomePathForRole(user.role) : null;
  const [filter, setFilter] = useState('all');

  const [phase, setPhase] = useState('enter');
  const [clickedReveal, setClickedReveal] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('meet'), 180);
    const t2 = setTimeout(() => setPhase('settle'), 1450);
    const t3 = setTimeout(() => setPhase('expanded'), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const isExpanded = phase === 'expanded';
  const isSettled = phase === 'settle' || isExpanded;
  const hasMet = phase === 'meet' || isSettled;

  const scrollTrackRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: scrollTrackRef,
    offset: ['start start', 'end end'],
  });

  // Softer spring for silky-smooth scroll inertia
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 65,
    damping: 24,
    mass: 0.7,
  });

  const [scrollStarted, setScrollStarted] = useState(false);
  const [navUnlockedByScroll, setNavUnlockedByScroll] = useState(false);
  const [inSplitPhase, setInSplitPhase] = useState(false);
  // Once the user finishes the intro scroll and reaches the split hero,
  // lock the visual state in place WITHOUT collapsing height mid-scroll
  // (eliminating the sudden jump to the bottom caused by fighting Lenis).
  const [heroCompleted, setHeroCompleted] = useState(false);
  const lockedProgress = useMotionValue(1);
  const activeProgress = heroCompleted ? lockedProgress : smoothProgress;

  useEffect(() => {
    const unsubRaw = scrollYProgress.on('change', (v) => {
      if (heroCompleted) return;
      setScrollStarted(v > 0.04);
      setNavUnlockedByScroll(v > 0.25);
    });
    const unsubSmooth = smoothProgress.on('change', (v) => {
      if (heroCompleted) return;
      setInSplitPhase(v > 0.72);
      if (v >= 0.96) {
        setHeroCompleted(true);
        setInSplitPhase(true);
      }
    });
    return () => {
      unsubRaw();
      unsubSmooth();
    };
  }, [scrollYProgress, smoothProgress, heroCompleted]);

  const showNav = heroCompleted || clickedReveal || navUnlockedByScroll;
  const showClickHeroCta = !heroCompleted && clickedReveal && !scrollStarted;

  // Clockwise orbital rotation of the entire 6-card deck around the center as cards emerge
  const deckRotate = useTransform(activeProgress, [0.02, 0.34, 0.42], [-65, 0, 0]);

  // Title stays dead center on arrival & Spatial spread, fades cleanly as Linear deck converges
  const markOpacity = useTransform(activeProgress, [0, 0.3, 0.44], [1, 1, 0]);
  const markScale = useTransform(activeProgress, [0, 0.24, 0.3, 0.44], [1, 0.92, 0.92, 0.84]);
  const markY = useTransform(activeProgress, [0, 0.3, 0.44], [0, -8, -24]);

  // Linear caption shown briefly during the horizontal Linear deck beat
  const linearCaptionOpacity = useTransform(activeProgress, [0.42, 0.5, 0.6, 0.68], [0, 1, 1, 0]);
  const linearCaptionY = useTransform(activeProgress, [0.42, 0.5], [10, 0]);

  // Right-side summary panel waits until cards have moved LEFT (0.76 -> 0.94) so they never overlap
  const rightPanelOpacity = useTransform(activeProgress, [0.76, 0.94], [0, 1]);
  const rightPanelX = useTransform(activeProgress, [0.76, 0.94], [64, 0]);
  const rightPanelPointer = useTransform(activeProgress, (v) => (v > 0.78 ? 'auto' : 'none'));

  function handleScrollToLinear(e) {
    e.stopPropagation();
    if (!scrollTrackRef.current) return;
    const rect = scrollTrackRef.current.getBoundingClientRect();
    const targetTop = window.scrollY + rect.top + scrollTrackRef.current.offsetHeight * 0.55;
    window.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  function handleStageClick() {
    if (!clickedReveal) {
      setClickedReveal(true);
    }
  }

  const visibleSlots =
    filter === 'all' ? PREVIEW_SLOTS : PREVIEW_SLOTS.filter((slot) => slot.status === filter);

  return (
    <div className="br-landing">
      {/* Header hidden on pure arrival screen; appears on click OR scroll */}
      <motion.header
        className="br-landing-nav br-landing-nav-fixed"
        initial={false}
        animate={
          showNav
            ? { opacity: 1, y: 0, pointerEvents: 'auto' }
            : { opacity: 0, y: -18, pointerEvents: 'none' }
        }
        transition={{ duration: 0.36, ease: UNFOLD_EASE }}
      >
        <div className="br-landing-nav-inner">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <BrandLogo variant="inline" />
          </Link>

          <nav className="br-landing-links" aria-label="Primary">
            <a href="#workflow">Workflow</a>
            <a href="#analyzer">Analyzer</a>
            <a href="#portals">Dual Portals</a>
          </nav>

          <div className="actions">
            <SkyThemeToggle theme={theme} onToggle={toggleTheme} />
            {user ? (
              <Link className="btn btn-primary btn-sm" to={dashboardPath}>
                Dashboard →
              </Link>
            ) : (
              <>
                <Link className="btn btn-secondary btn-sm" to="/login">
                  Log in
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.header>

      {/* Single seamless scroll stage:
          1) Dead-center arrival (frozen until click or scroll)
          2) Spatial spread -> Hero CTAs
          3) Horizontal Linear deck (01 -> 06)
          4) Deck moves LEFT + Live Brief Breakdown glides into RIGHT empty space */}
      <section
        id="workflow"
        ref={scrollTrackRef}
        className="br-arrival-scroll-track br-track-extended"
      >
        <div
          className="br-arrival-sticky"
          onClick={handleStageClick}
          style={{ cursor: !showNav && isExpanded ? 'pointer' : 'default' }}
        >
          {/* Workflow Cards Deck — orbits clockwise around center as cards emerge */}
          <motion.div
            className="br-card-deck"
            style={{ rotate: deckRotate }}
            aria-hidden="true"
          >
            {WORKFLOW_CARDS.map((card) => (
              <ScrollWorkflowCard
                key={card.id}
                card={card}
                progress={activeProgress}
              />
            ))}
          </motion.div>

          {/* Right-side hero content & live brief preview (enters RIGHT side after deck converges and moves LEFT) */}
          <motion.div
            className="br-split-right-panel"
            style={{
              opacity: rightPanelOpacity,
              x: rightPanelX,
              pointerEvents: rightPanelPointer,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Clean Full-Width Top Meta Bar */}
            <div className="br-split-topbar">
              <p className="br-eyebrow" style={{ margin: 0 }}>
                BriefReady · Verified Scope
              </p>
              <span
                className="badge badge-confirmed"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
              >
                <ShieldIcon style={{ width: 12, height: 12 }} />
                1 email redacted
              </span>
            </div>

            {/* Full-Width Balanced Headline */}
            <h2 className="br-split-title br-split-title-wide">
              Turn vague client messages into verified scope, find the right freelancer, and track every milestone.
            </h2>

            {/* Tinted 9-Slot Analysis Progress Well */}
            <div className="br-split-progress-well">
              <div className="br-split-progress-meta">
                <span>9-SLOT ANALYSIS PREVIEW</span>
                <span className="br-split-progress-stats">2 Confirmed · 1 Unclear · 6 Ready</span>
              </div>
              <div className="br-split-progress-track" aria-hidden="true">
                <span className="br-prog-confirmed" />
                <span className="br-prog-unclear" />
              </div>
            </div>

            {/* Crisp Verification Rows with Straight Inset Accent Bars */}
            <div className="br-split-slots">
              {PREVIEW_SLOTS.slice(0, 3).map((slot) => {
                const isQuote = slot.note.startsWith('Quote:');
                const cleanNote = slot.note.replace(/^(Quote|Clarify):\s*/, '');
                return (
                  <div key={slot.id} className={`br-split-slot br-slot-bar-${slot.status}`}>
                    <div className="br-slot-top">
                      <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{slot.label}</strong>
                      <span className={`badge badge-${slot.status}`}>
                        {slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}
                      </span>
                    </div>
                    <p className="br-split-note br-split-note-labeled">
                      <span className={`br-note-tag br-note-tag-${slot.status}`}>
                        {isQuote ? 'QUOTE' : 'CLARIFY'}
                      </span>
                      <span>{cleanNote}</span>
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="br-split-actions br-split-actions-wide">
              <Link className="btn btn-primary btn-lg br-cta-grow" to={user ? dashboardPath : '/register'}>
                {user ? 'Open Dashboard →' : 'Start free →'}
              </Link>
              <Link className="btn btn-secondary btn-lg br-cta-grow" to="/review">
                Try without login
              </Link>
            </div>

            <div className="br-split-trust br-split-trust-flex">
              <span>Groq AI (openai/gpt-oss-120b)</span>
              <span>18 currencies · 3-strike protection</span>
            </div>
          </motion.div>

          {/* Dead-center arrival lockup */}
          <motion.div
            className="br-arrival-lockup-abs"
            style={{ opacity: markOpacity, scale: markScale, y: markY }}
          >
            <motion.div
              className="br-mark-frame"
              initial={false}
              animate={{ y: showClickHeroCta ? -64 : 0 }}
              transition={{ duration: 0.45, ease: UNFOLD_EASE }}
            >
              <motion.span
                className="br-letter br-b"
                initial={{
                  y: '-48vh',
                  scaleY: 1.24,
                  rotate: -14,
                  opacity: 0,
                  filter: 'blur(22px)',
                }}
                animate={
                  isSettled
                    ? { y: 0, scaleY: 1, rotate: 0, opacity: 1, filter: 'blur(0px)' }
                    : hasMet
                    ? { y: 0, scaleY: 1, rotate: -14, opacity: 1, filter: 'blur(0px)' }
                    : {}
                }
                transition={{
                  y: IMPACT_SPRING,
                  scaleY: { ...IMPACT_SPRING, delay: 0.08 },
                  rotate: { type: 'spring', stiffness: 150, damping: 14 },
                  opacity: { duration: 0.7, ease: 'easeOut' },
                  filter: { duration: 1.2, ease: UNFOLD_EASE },
                }}
              >
                B
              </motion.span>

              <motion.span
                className="br-expand br-rief"
                initial={{ maxWidth: 0, opacity: 0, filter: 'blur(8px)' }}
                animate={
                  isExpanded
                    ? { maxWidth: '3.2em', opacity: 1, filter: 'blur(0px)' }
                    : { maxWidth: 0, opacity: 0, filter: 'blur(8px)' }
                }
                transition={{ duration: 1.25, ease: UNFOLD_EASE }}
              >
                rief
              </motion.span>

              <motion.span
                className="br-letter br-r"
                initial={{
                  y: '48vh',
                  scaleY: 1.24,
                  rotate: 14,
                  opacity: 0,
                  filter: 'blur(22px)',
                }}
                animate={
                  isSettled
                    ? { y: 0, scaleY: 1, rotate: 0, opacity: 1, filter: 'blur(0px)' }
                    : hasMet
                    ? { y: 0, scaleY: 1, rotate: 14, opacity: 1, filter: 'blur(0px)' }
                    : {}
                }
                transition={{
                  y: { ...IMPACT_SPRING, delay: 0.08 },
                  scaleY: { ...IMPACT_SPRING, delay: 0.14 },
                  rotate: { type: 'spring', stiffness: 150, damping: 14 },
                  opacity: { duration: 0.7, ease: 'easeOut', delay: 0.08 },
                  filter: { duration: 1.2, ease: UNFOLD_EASE, delay: 0.08 },
                }}
              >
                R
              </motion.span>

              <motion.span
                className="br-expand br-eady"
                initial={{ maxWidth: 0, opacity: 0, filter: 'blur(8px)' }}
                animate={
                  isExpanded
                    ? { maxWidth: '3.8em', opacity: 1, filter: 'blur(0px)' }
                    : { maxWidth: 0, opacity: 0, filter: 'blur(8px)' }
                }
                transition={{ duration: 1.25, ease: UNFOLD_EASE, delay: 0.14 }}
              >
                eady
              </motion.span>

              <motion.span
                className="br-dot"
                aria-hidden="true"
                initial={{ y: -60, scale: 0, opacity: 0, filter: 'blur(6px)' }}
                animate={
                  isExpanded
                    ? { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }
                    : { y: -60, scale: 0, opacity: 0, filter: 'blur(6px)' }
                }
                transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.9 }}
              />
            </motion.div>

            <motion.p
              className="br-intro-tagline br-arrival-tagline-abs"
              initial={{ opacity: 0, y: 12 }}
              animate={
                isExpanded && !scrollStarted && !clickedReveal
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: -8 }
              }
              transition={{ duration: 0.4, ease: UNFOLD_EASE, delay: showNav ? 0 : 0.7 }}
            >
              Clarity before you commit.
            </motion.p>
          </motion.div>

          {/* Click-only hero subtitle & CTAs (perfectly centered via left:0 right:0 margin:auto).
              Hidden while scrolling until cards fully converge & slide left into the split panel. */}
          <motion.div
            className="br-hero-follow-abs br-hero-follow-dark"
            initial={false}
            animate={
              showClickHeroCta
                ? { opacity: 1, y: 0, pointerEvents: 'auto' }
                : { opacity: 0, y: 18, pointerEvents: 'none' }
            }
            transition={{ duration: 0.35, ease: UNFOLD_EASE }}
          >
            <p className="br-hero-subtitle">
              Turn vague client messages into verified scope, find the right freelancer, and track every milestone.
            </p>

            <div className="br-hero-cta" onClick={(e) => e.stopPropagation()}>
              <Link className="btn btn-primary btn-lg" to={user ? dashboardPath : '/register'}>
                {user ? 'Open Dashboard →' : 'Start free'}
              </Link>
              <Link className="btn btn-secondary btn-lg" to="/review">
                Try without login
              </Link>
            </div>

            <button
              type="button"
              className="br-hero-pill"
              style={{ marginTop: 18 }}
              onClick={handleScrollToLinear}
            >
              <span className="br-hero-dot" aria-hidden="true" />
              <span>Scroll to animate workflow cards</span>
            </button>
          </motion.div>

          <motion.div
            className="br-linear-caption"
            style={{ opacity: linearCaptionOpacity, y: linearCaptionY, bottom: 18 }}
          >
            <span className="br-linear-caption-text">
              LINEAR PIPELINE · 01 → 06 · KEEP SCROLLING TO INSPECT LIVE
            </span>
          </motion.div>
        </div>
      </section>

      <main className="br-landing-main">
        {/* Section Intro above Live Analyzer */}
        <motion.div
          className="br-section-intro"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.36, ease: UNFOLD_EASE }}
        >
          <p className="br-eyebrow">01 · Interactive Analyzer</p>
          <h2 className="br-section-title">Inspect how BriefReady structures a messy request.</h2>
          <p className="br-section-sub">
            Filter between Confirmed, Unclear, and Missing slots — every confirmed item is backed by an exact client quote.
          </p>
        </motion.div>

        {/* Interactive AI Brief Verifier Preview */}
        <motion.section
          id="analyzer"
          className="br-analyzer-card"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: UNFOLD_EASE }}
        >
          <div className="br-analyzer-head">
            <div className="br-analyzer-title-wrap">
              <strong>AI Brief Verifier</strong>
              <span
                className="badge badge-confirmed"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <ShieldIcon style={{ width: 12, height: 12 }} />
                1 email redacted
              </span>
            </div>

            <div className="br-filter-pills" role="tablist" aria-label="Filter brief slots">
              {FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.key}
                  className={`br-filter-pill ${filter === item.key ? 'active' : ''}`}
                  onClick={() => setFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="br-analyzer-body">
            <div className="br-raw-panel">
              <div className="br-raw-meta">
                <span>Raw client message</span>
                <span style={{ fontFamily: 'var(--font-mono)' }}>186 / 3000 chars</span>
              </div>
              <div className="br-raw-box">
                &ldquo;Mate, develop me a burger website! Needs a menu page, online ordering, maybe table booking, and launch by Feb 15. Reach me at{' '}
                <span className="br-redacted-tag">[EMAIL REDACTED]</span>&rdquo;
              </div>
              <div className="br-raw-meta">
                <span>PII scrubbed locally before analysis</span>
                <span
                  style={{
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 500,
                  }}
                >
                  9 slots checked
                </span>
              </div>
            </div>

            <div className="br-slot-list">
              {visibleSlots.map((slot) => (
                <div key={slot.id} className={`br-slot-item br-slot-accent-${slot.status}`}>
                  <div className="br-slot-top">
                    <div className="br-slot-label">
                      <strong>{slot.label}</strong>
                      <span className="br-slot-prio">{slot.priority}</span>
                    </div>
                    <span className={`badge badge-${slot.status}`}>
                      {slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}
                    </span>
                  </div>
                  <p className="br-slot-note">{slot.note}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Dual-Portal Role Comparison */}
        <motion.section
          id="portals"
          className="br-dual-section"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: UNFOLD_EASE }}
        >
          <div className="br-section-intro" style={{ marginBottom: 20 }}>
            <p className="br-eyebrow">02 · Built for Both Sides</p>
            <h2 className="br-section-title">One verified workspace. Clear role boundaries.</h2>
          </div>

          <div className="br-dual-grid">
            <article className="br-portal-card">
              <div className="br-portal-head">
                <span className="badge badge-confirmed">Client Portal</span>
                <span className="br-feature-meta">/dashboard</span>
              </div>
              <h3>Approve scopes, lock budgets, stay in control.</h3>
              <ul className="br-portal-list">
                <li>Create &amp; approve versioned scopes (v1+)</li>
                <li>Filter freelancers across 8 specialty fields &amp; 18 currencies</li>
                <li>Read-only delivery tracking &amp; locked budget protection</li>
                <li>3-strike Trust &amp; Safety reports and appeals</li>
              </ul>
              <Link className="btn btn-secondary btn-sm" to="/register">
                Open Client Portal →
              </Link>
            </article>

            <article className="br-portal-card">
              <div className="br-portal-head">
                <span className="badge badge-unclear">Freelancer Hub</span>
                <span className="br-feature-meta">/freelancer</span>
              </div>
              <h3>Quote clearly, execute on Kanban, protect your scope.</h3>
              <ul className="br-portal-list">
                <li>Discover briefs with pre-checked requirements</li>
                <li>Negotiate budgets, deadlines &amp; dual-signed agreements</li>
                <li>Run Kanban boards, milestones &amp; deliverable submissions</li>
                <li>Multi-tool Groq AI Assistant for planning &amp; scope risk</li>
              </ul>
              <Link className="btn btn-secondary btn-sm" to="/register">
                Open Freelancer Hub →
              </Link>
            </article>
          </div>
        </motion.section>

        {/* 3-Column Feature Cards */}
        <section className="br-feature-grid">
          {FEATURES.map((item, idx) => (
            <article key={item.title} className="br-feature-card br-feature-card-enhanced">
              <div className="br-feature-top">
                <span className="br-feature-index">0{idx + 1}</span>
                <span className="br-feature-meta">{item.meta}</span>
              </div>
              <h3 className="br-feature-heading">{item.title}</h3>
              <p>{item.desc}</p>
            </article>
          ))}
        </section>

        {/* Bottom CTA Banner */}
        <section className="br-cta-banner">
          <div>
            <p className="br-eyebrow" style={{ marginBottom: 6 }}>Ready to start</p>
            <h2>Turn your next client message into verified scope.</h2>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>
              No credit card required · Try the AI Brief Analyzer immediately or create a dual-role account.
            </p>
          </div>
          <div className="br-cta-banner-actions">
            <Link className="btn btn-primary btn-lg" to={user ? dashboardPath : '/register'}>
              {user ? 'Open Dashboard →' : 'Start free →'}
            </Link>
            <Link className="btn btn-secondary btn-lg" to="/review">
              Try without login
            </Link>
          </div>
        </section>
      </main>

      <footer className="br-landing-footer">
        <div className="br-landing-footer-inner">
          <span>BriefReady — Structured client briefs &amp; dual-role delivery</span>
          <div className="br-footer-links">
            <Link to="/review">Try Brief Review</Link>
            <Link to="/login">Client Portal</Link>
            <Link to="/login">Freelancer Hub</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
