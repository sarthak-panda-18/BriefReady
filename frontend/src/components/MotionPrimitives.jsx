import { useEffect, useRef, useState } from 'react';
import { motion, useSpring, useTransform } from 'motion/react';

/**
 * Inspired by motion-primitives.com SlidingNumber:
 * smoothly springs between numeric values.
 */
export function AnimatedNumber({ value }) {
  const numeric = Number(value) || 0;
  const spring = useSpring(numeric, { stiffness: 90, damping: 18, mass: 0.7 });
  const rounded = useTransform(spring, (latest) => Math.round(latest));
  const [display, setDisplay] = useState(numeric);

  useEffect(() => {
    spring.set(numeric);
  }, [numeric, spring]);

  useEffect(() => {
    const unsubscribe = rounded.on('change', (v) => setDisplay(v));
    return () => unsubscribe();
  }, [rounded]);

  return <span>{display}</span>;
}

/**
 * Inspired by motion-primitives.com Spotlight:
 * subtle cursor-following radial glow on cards (warm neutral tone, zero purple).
 */
export function SpotlightCard({
  children,
  className = '',
  style = {},
  onClick,
  onKeyDown,
  role,
  tabIndex,
  delay = 0,
}) {
  const cardRef = useRef(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  function handleMouseMove(e) {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  }

  return (
    <motion.article
      ref={cardRef}
      className={`spotlight-card ${className}`}
      style={style}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -3 }}
      whileTap={onClick ? { scale: 0.985 } : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
      onClick={onClick}
      onKeyDown={onKeyDown}
      role={role}
      tabIndex={tabIndex}
    >
      <span
        className="spotlight-glow"
        aria-hidden="true"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(240px circle at ${spot.x}px ${spot.y}px, rgba(5, 150, 105, 0.08), transparent 70%)`,
        }}
      />
      {children}
    </motion.article>
  );
}
