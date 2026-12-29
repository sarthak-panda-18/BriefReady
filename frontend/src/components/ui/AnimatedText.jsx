import { useEffect, useRef } from 'react';

/**
 * Adapted from https://21st.dev/@designali-in/components/animated-text
 * Plain React (JavaScript) + CSS version matching BriefReady's stack
 * (no TypeScript, Tailwind, or Next.js styled-jsx required).
 */
export function AnimatedText({
  text,
  fontSize,
  minWeight = 250,
  maxWeight = 800,
  animationDuration = 1.6,
  delayMultiplier = 0.14,
  className = '',
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const spans = containerRef.current.querySelectorAll('span');
    const numLetters = spans.length;

    spans.forEach((span, i) => {
      const mappedIndex = i - numLetters / 2;
      span.style.animationDelay = `${mappedIndex * delayMultiplier}s`;
    });
  }, [text, delayMultiplier]);

  return (
    <span
      ref={containerRef}
      aria-label={text}
      className={`animated-text ${className}`}
      style={{
        ...(fontSize ? { fontSize: `${fontSize}px` } : {}),
        '--at-min-weight': minWeight,
        '--at-max-weight': maxWeight,
        '--at-duration': `${animationDuration}s`,
      }}
    >
      {text.split('').map((char, index) => (
        <span
          key={`${char}-${index}`}
          aria-hidden="true"
          className="animated-text-char"
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </span>
  );
}

export default AnimatedText;
