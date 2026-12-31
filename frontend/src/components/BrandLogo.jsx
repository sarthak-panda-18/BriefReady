import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const IMPACT_SPRING = { type: 'spring', stiffness: 42, damping: 16, mass: 1.5 };
const UNFOLD_EASE = [0.22, 1, 0.36, 1];

/**
 * Kinetic BR → BriefReady. brand mark powered by Motion (motion.dev).
 * - "intro": B drops from top with motion blur, R rockets up from bottom with motion blur,
 *   they collide with an emerald shockwave ring as "BR", then unfold into "BriefReady.".
 * - "inline" / "light": compact lockup that expands/collapses cleanly with the sidebar.
 */
export function BrandLogo({ variant = 'inline', onDone, collapsed = false }) {
  const [phase, setPhase] = useState('enter');

  useEffect(() => {
    if (variant !== 'intro') {
      const t = setTimeout(() => setPhase('expanded'), 160);
      return () => clearTimeout(t);
    }

    document.documentElement.classList.add('br-intro-active');
    document.body.classList.add('br-intro-active');

    const t1 = setTimeout(() => setPhase('meet'), 180);
    const t2 = setTimeout(() => setPhase('settle'), 1650);
    const t3 = setTimeout(() => setPhase('expanded'), 2700);
    const t4 = setTimeout(() => dismiss(), 3450);

    let dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      window.scrollTo({ top: 0 });
      if (onDone) onDone();
    }

    function handleKeyDown(e) {
      if (e.key === 'Enter' || e.key === ' ' || e.code === 'Space' || e.key === 'ArrowDown') {
        e.preventDefault();
        dismiss();
      }
    }

    function handleWheel(e) {
      if (Math.abs(e.deltaY) > 4 || Math.abs(e.deltaX) > 4) {
        dismiss();
      }
    }

    function handleTouchMove() {
      dismiss();
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });

    return () => {
      document.documentElement.classList.remove('br-intro-active');
      document.body.classList.remove('br-intro-active');
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [variant, onDone]);

  if (variant === 'intro') {
    const isExpanded = phase === 'expanded';
    const isSettled = phase === 'settle' || isExpanded;
    const hasMet = phase === 'meet' || isSettled;

    return (
      <motion.div
        className="br-intro-overlay"
        initial={{ opacity: 1 }}
        exit={{
          opacity: 0,
          scale: 1.04,
          filter: 'blur(8px)',
          transition: { duration: 0.7, ease: UNFOLD_EASE },
        }}
        onClick={() => {
          window.scrollTo({ top: 0 });
          if (onDone) onDone();
        }}
        style={{ cursor: isExpanded ? 'pointer' : 'default' }}
        role="presentation"
      >
        <div className="br-intro-stage">
          <div className="br-mark-frame">
            {/* B (red) arrives in the middle tilted left, then settles upright to 0° */}
            <motion.span
              className="br-letter br-b"
              initial={{
                y: '-56vh',
                scaleY: 1.28,
                rotate: -14,
                opacity: 0,
                filter: 'blur(26px)',
              }}
              animate={
                isSettled
                  ? {
                      y: 0,
                      scaleY: 1,
                      rotate: 0,
                      opacity: 1,
                      filter: 'blur(0px)',
                    }
                  : hasMet
                  ? {
                      y: 0,
                      scaleY: 1,
                      rotate: -14,
                      opacity: 1,
                      filter: 'blur(0px)',
                    }
                  : {}
              }
              transition={{
                y: IMPACT_SPRING,
                scaleY: { ...IMPACT_SPRING, delay: 0.08 },
                rotate: { type: 'spring', stiffness: 150, damping: 14 },
                opacity: { duration: 0.8, ease: 'easeOut' },
                filter: { duration: 1.35, ease: UNFOLD_EASE },
              }}
            >
              B
            </motion.span>

            <motion.span
              className="br-expand br-rief"
              initial={{ maxWidth: 0, opacity: 0, filter: 'blur(10px)' }}
              animate={
                isExpanded
                  ? { maxWidth: '3.2em', opacity: 1, filter: 'blur(0px)' }
                  : { maxWidth: 0, opacity: 0, filter: 'blur(10px)' }
              }
              transition={{ duration: 1.85, ease: UNFOLD_EASE }}
            >
              rief
            </motion.span>

            {/* R (white) arrives in the middle tilted right, then settles upright to 0° */}
            <motion.span
              className="br-letter br-r"
              initial={{
                y: '56vh',
                scaleY: 1.28,
                rotate: 14,
                opacity: 0,
                filter: 'blur(26px)',
              }}
              animate={
                isSettled
                  ? {
                      y: 0,
                      scaleY: 1,
                      rotate: 0,
                      opacity: 1,
                      filter: 'blur(0px)',
                    }
                  : hasMet
                  ? {
                      y: 0,
                      scaleY: 1,
                      rotate: 14,
                      opacity: 1,
                      filter: 'blur(0px)',
                    }
                  : {}
              }
              transition={{
                y: { ...IMPACT_SPRING, delay: 0.1 },
                scaleY: { ...IMPACT_SPRING, delay: 0.16 },
                rotate: { type: 'spring', stiffness: 150, damping: 14 },
                opacity: { duration: 0.8, ease: 'easeOut', delay: 0.1 },
                filter: { duration: 1.35, ease: UNFOLD_EASE, delay: 0.1 },
              }}
            >
              R
            </motion.span>

            <motion.span
              className="br-expand br-eady"
              initial={{ maxWidth: 0, opacity: 0, filter: 'blur(10px)' }}
              animate={
                isExpanded
                  ? { maxWidth: '3.8em', opacity: 1, filter: 'blur(0px)' }
                  : { maxWidth: 0, opacity: 0, filter: 'blur(10px)' }
              }
              transition={{ duration: 1.85, ease: UNFOLD_EASE, delay: 0.2 }}
            >
              eady
            </motion.span>

            {/* Emerald period drops in straight from above */}
            <motion.span
              className="br-dot"
              aria-hidden="true"
              initial={{ y: -70, scale: 0, opacity: 0, filter: 'blur(8px)' }}
              animate={
                isExpanded
                  ? { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }
                  : { y: -70, scale: 0, opacity: 0, filter: 'blur(8px)' }
              }
              transition={{
                type: 'spring',
                stiffness: 160,
                damping: 14,
                delay: 1.35,
              }}
            />
          </div>

          <motion.p
            className="br-intro-tagline"
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={
              isExpanded
                ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                : { opacity: 0, y: 14, filter: 'blur(6px)' }
            }
            transition={{ duration: 1.35, ease: UNFOLD_EASE, delay: 1.25 }}
          >
            Clarity before you commit.
          </motion.p>
        </div>
      </motion.div>
    );
  }

  const showFull = phase === 'expanded' && !collapsed;

  return (
    <span className={`br-logo br-logo-${variant}`} aria-label="BriefReady">
      <span className="br-logo-badge" aria-hidden="true">
        <span className="br-mini-b">B</span>
        <motion.span
          className="br-mini-expand br-mini-rief"
          initial={{ maxWidth: 0, opacity: 0 }}
          animate={
            showFull
              ? { maxWidth: '3em', opacity: 1 }
              : { maxWidth: 0, opacity: 0 }
          }
          transition={{ duration: 0.45, ease: UNFOLD_EASE }}
        >
          rief
        </motion.span>
        <span className="br-mini-r">R</span>
        <motion.span
          className="br-mini-expand br-mini-eady"
          initial={{ maxWidth: 0, opacity: 0 }}
          animate={
            showFull
              ? { maxWidth: '3.6em', opacity: 1 }
              : { maxWidth: 0, opacity: 0 }
          }
          transition={{ duration: 0.45, ease: UNFOLD_EASE, delay: showFull ? 0.06 : 0 }}
        >
          eady
        </motion.span>
        <motion.span
          className="br-mini-dot"
          initial={{ scale: 0 }}
          animate={phase === 'expanded' ? { scale: 1 } : { scale: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.2 }}
        />
      </span>
    </span>
  );
}

export default BrandLogo;
