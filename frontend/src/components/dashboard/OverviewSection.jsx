import { AnimatedNumber } from '../MotionPrimitives.jsx';
import { ArrowRightIcon, PlusIcon } from '../Icons.jsx';

function OverviewSection({
  user,
  projects,
  freelancers,
  activity,
  onNavigate,
}) {
  const activeCount = projects.filter((p) =>
    ['approved', 'negotiating', 'in_progress'].includes(p.status)
  ).length;
  const openProposals = projects.reduce(
    (sum, p) => sum + (p.proposals || []).filter((pr) => pr.status === 'pending').length,
    0
  );
  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const pendingExtensions = projects.reduce(
    (sum, p) => sum + (p.extensionRequests || []).filter((e) => e.status === 'pending').length,
    0
  );

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Overview</h2>
          <p className="muted">
            {user?.accountType === 'company' && user?.companyName
              ? `${user.companyName}${user.industry ? ` · ${user.industry}` : ''}`
              : user?.industry || 'Client workspace'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onNavigate('create')}
        >
          <PlusIcon width={14} height={14} />
          New project
        </button>
      </div>

      <div className="overview-grid-5">
        <div className="kpi-card">
          <span className="kpi-label">Active projects</span>
          <strong className="kpi-value">
            <AnimatedNumber value={activeCount} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Open proposals</span>
          <strong className="kpi-value">
            <AnimatedNumber value={openProposals} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending extensions</span>
          <strong className="kpi-value">
            <AnimatedNumber value={pendingExtensions} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Completed</span>
          <strong className="kpi-value">
            <AnimatedNumber value={completedCount} />
          </strong>
        </div>
        <div className={`kpi-card ${(user?.strikes || 0) > 0 ? 'kpi-danger' : ''}`}>
          <span className="kpi-label">Strikes</span>
          <strong className="kpi-value">
            <AnimatedNumber value={user?.strikes || 0} /> / 3
          </strong>
        </div>
      </div>

      <div className="overview-split">
        <div className="card">
          <div className="snapshot-head">
            <h3>Recent activity</h3>
            <span className="pill-counter">{activity.length}</span>
          </div>
          {activity.length === 0 ? (
            <p className="muted">Actions you take will appear here.</p>
          ) : (
            <ul className="activity-list">
              {activity.slice(0, 8).map((item) => (
                <li key={item.id} className="activity-row">
                  <span className="activity-dot" />
                  <div className="activity-body">
                    <strong>{item.title}</strong>
                    {item.detail && <small className="muted">{item.detail}</small>}
                  </div>
                  <time className="activity-time">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="snapshot-head">
            <h3>Quick jump</h3>
            <span className="pill-counter">{freelancers.length} talent</span>
          </div>
          <div className="quick-links">
            <button
              type="button"
              className="quick-link-btn"
              onClick={() => onNavigate('create')}
            >
              <span>Create &amp; approve brief</span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            <button
              type="button"
              className="quick-link-btn"
              onClick={() => onNavigate('projects')}
            >
              <span>Open project workspace ({projects.length})</span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            <button
              type="button"
              className="quick-link-btn"
              onClick={() => onNavigate('freelancers')}
            >
              <span>Discover freelancers &amp; skill match</span>
              <ArrowRightIcon width={14} height={14} />
            </button>
            <button
              type="button"
              className="quick-link-btn"
              onClick={() => onNavigate('profile')}
            >
              <span>Edit profile &amp; company info</span>
              <ArrowRightIcon width={14} height={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default OverviewSection;
