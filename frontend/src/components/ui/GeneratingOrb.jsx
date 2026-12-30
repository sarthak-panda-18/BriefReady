/**
 * Luminous rotating orb loader inspired by the BriefReady AI generation spec.
 * Works cleanly in both light and dark modes.
 */
export default function GeneratingOrb({ label = 'Generating', size = 112 }) {
  return (
    <div
      className="br-gen-orb-wrap"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div
        className="br-gen-orb"
        style={{ width: size, height: size }}
      >
        <div className="br-gen-orb-ring" aria-hidden="true" />
        <div className="br-gen-orb-core">
          <span className="br-gen-orb-text">{label}</span>
        </div>
      </div>
    </div>
  );
}
