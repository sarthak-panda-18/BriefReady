import { useEffect, useState } from 'react';

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('br_theme') || 'light';
    } catch {
      return 'light';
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

    // Smooth circular expansion from the top-left corner for both themes.
    const frames = {
      clipPath: [
        'circle(0% at 0% 0%)',
        'circle(75% at 0% 0%)',
        'circle(155% at 0% 0%)',
      ],
    };

    transition.ready
      .then(() => {
        document.documentElement.animate(frames, {
          duration: 1100,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      .catch(() => {
        // Ignore if interrupted by rapid toggles.
      });
  };

  return { theme, setTheme, toggleTheme };
}
