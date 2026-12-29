import { useEffect, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('br_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('br_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!document.startViewTransition || reduced) {
      setTheme(next);
      return;
    }

    const transition = document.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', next);
      setTheme(next);
    });

    // Lunar eclipse sweep:
    // - Going dark: moon shadow sweeps smoothly from top-right across the page.
    // - Going light: dawn arc washes softly down from the top horizon.
    const frames =
      next === 'dark'
        ? {
            clipPath: [
              'ellipse(22% 38% at 115% 18%)',
              'ellipse(85% 95% at 75% 42%)',
              'ellipse(175% 175% at 50% 50%)',
            ],
          }
        : {
            clipPath: [
              'ellipse(135% 8% at 50% -6%)',
              'ellipse(155% 85% at 50% 10%)',
              'ellipse(175% 175% at 50% 35%)',
            ],
          };

    transition.ready
      .then(() => {
        document.documentElement.animate(frames, {
          duration: 1800,
          easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      .catch(() => {
        // Ignore if interrupted by rapid toggles.
      });
  };

  return { theme, setTheme, toggleTheme };
}
