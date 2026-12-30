/**
 * Unified sticky right-column summary sidebar used by BOTH
 * the Client Profile and Freelancer Profile pages.
 */
export default function ProfileStatsSidebar({
  role = 'client',
  completionPercent = 0,
  missingItems = [],
  stats = [],
  strikes = 0,
}) {
  return (
    <aside className="br-profile-aside">
      {/* Completion Card */}
      <div className="br-side-card">
        <div className="br-side-head">
          <h4>Profile completion</h4>
          <span className="br-side-pct">{completionPercent}%</span>
        </div>
        <div className="br-side-track" aria-hidden="true">
          <span
            className="br-side-fill"
            style={{ width: `${Math.min(100, Math.max(0, completionPercent))}%` }}
          />
        </div>
        {missingItems.length > 0 ? (
          <ul className="br-side-missing">
            {missingItems.slice(0, 4).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="br-side-complete">All key profile details are complete.</p>
        )}
      </div>

      {/* Stats & Trust Snapshot Card */}
      <div className="br-side-card">
        <div className="br-side-head">
          <h4>{role === 'freelancer' ? 'Freelancer stats' : 'Client stats'}</h4>
          <span className={`badge ${strikes === 0 ? 'badge-confirmed' : 'badge-missing'}`}>
            {strikes}/3 Strikes
          </span>
        </div>
        <div className="br-side-stats">
          {stats.map((s) => (
            <div key={s.label} className="br-side-stat">
              <span className="br-side-stat-label">{s.label}</span>
              <strong className="br-side-stat-value">{s.value}</strong>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
