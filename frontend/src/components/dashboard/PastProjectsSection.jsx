import { formatMoney } from '../../constants/catalog.js';

function PastProjectsSection({ projects, requests, loading, onGoTracking }) {
  const completedProjects = (projects || []).filter(
    (p) => p.status === 'completed'
  );
  const completedRequests = (requests || []).filter(
    (r) => r.status === 'completed'
  );

  const totalCompleted = completedProjects.length + completedRequests.length;

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Past Projects</h2>
          <p className="muted">Only completed projects and finished requests are shown here.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onGoTracking}
        >
          View active tracking
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading completed projects...</div>
      ) : totalCompleted === 0 ? (
        <div className="empty-state">
          <h3>No completed projects yet</h3>
          <p className="muted">
            Once a project or assigned request is marked as completed, it will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {completedRequests.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '0.65rem' }}>
                Completed Assigned Requests ({completedRequests.length})
              </h3>
              <div className="grid-cards">
                {completedRequests.map((req) => (
                  <article key={req.id} className="request-detail" style={{ padding: '1rem 1.15rem' }}>
                    <div className="req-item-top">
                      <strong>{req.title}</strong>
                      <span className="badge badge-status-completed">completed</span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.82rem', margin: '0.3rem 0' }}>
                      {req.field} · Freelancer:{' '}
                      <strong>{req.freelancer?.name || 'Freelancer'}</strong>
                    </p>
                    <p style={{ fontSize: '0.85rem', margin: '0.35rem 0 0' }}>
                      Final budget:{' '}
                      <strong>{formatMoney(req.budget, req.currency)}</strong>
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {completedProjects.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '0.65rem' }}>
                Completed Projects ({completedProjects.length})
              </h3>
              <div className="grid-cards">
                {completedProjects.map((p) => (
                  <article key={p.id} className="request-detail" style={{ padding: '1rem 1.15rem' }}>
                    <div className="req-item-top">
                      <strong>{p.title}</strong>
                      <span className="badge badge-status-completed">completed</span>
                    </div>
                    <p className="muted" style={{ fontSize: '0.82rem', margin: '0.3rem 0' }}>
                      {(p.categories || []).join(' · ')}
                      {p.assignedFreelancer?.name ? ` · ${p.assignedFreelancer.name}` : ''}
                    </p>
                    <p style={{ fontSize: '0.85rem', margin: '0.35rem 0 0' }}>
                      Budget: <strong>{formatMoney(p.budget, p.currency)}</strong>
                      {p.deadline ? ` · Due: ${p.deadline}` : ''}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default PastProjectsSection;
