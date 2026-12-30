/**
 * Animated Day/Night Sky Theme Toggle Switch
 * - Light mode: layered blue sky, white clouds, glowing sun sliding left
 * - Dark mode: layered night sky, twinkling stars, cratered moon sliding right
 */
export default function SkyThemeToggle({ theme, onToggle, className = '' }) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`br-sky-toggle ${isDark ? 'is-dark' : 'is-light'} ${className}`}
    >
      {/* Layered sky rings */}
      <span className="br-sky-halo br-sky-halo-1" aria-hidden="true" />
      <span className="br-sky-halo br-sky-halo-2" aria-hidden="true" />
      <span className="br-sky-halo br-sky-halo-3" aria-hidden="true" />

      {/* Day clouds */}
      <span className="br-sky-clouds" aria-hidden="true">
        <span className="br-cloud br-cloud-1" />
        <span className="br-cloud br-cloud-2" />
        <span className="br-cloud br-cloud-3" />
      </span>

      {/* Night stars */}
      <span className="br-sky-stars" aria-hidden="true">
        <span className="br-star br-star-1" />
        <span className="br-star br-star-2" />
        <span className="br-star br-star-3" />
        <span className="br-star br-star-4" />
        <span className="br-star br-star-5" />
      </span>

      {/* Sliding Sun / Cratered Moon thumb */}
      <span className="br-sky-thumb" aria-hidden="true">
        <span className="br-moon-craters">
          <span className="br-crater br-crater-1" />
          <span className="br-crater br-crater-2" />
          <span className="br-crater br-crater-3" />
        </span>
      </span>
    </button>
  );
}
