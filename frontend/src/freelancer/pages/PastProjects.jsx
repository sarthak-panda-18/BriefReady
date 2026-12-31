import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../../constants/catalog.js';
import { fetchFreelancerWorkspaces } from '../services/workspaceService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function PastProjects() {
  const { getAccessToken } = useFreelancerAuth();
  const [completedWorkspaces, setCompletedWorkspaces] = useState([]);
  const [completedRequests, setCompletedRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError('');
      try {
        const token = getAccessToken?.() || undefined;
        const [wsRes, reqRes] = await Promise.all([
          fetchFreelancerWorkspaces('current', { token, signal }).catch(() => null),
          fetch('/api/requests', { credentials: 'include', signal }).catch(() => null),
        ]);

        const allWorkspaces = wsRes?.data?.workspaces || [];
        setCompletedWorkspaces(
          allWorkspaces.filter((w) => w.status === 'COMPLETED')
        );

        if (reqRes && reqRes.ok) {
          const reqData = await reqRes.json().catch(() => ({}));
          setCompletedRequests(
            (reqData.requests || []).filter((r) => r.status === 'completed')
          );
        } else {
          setCompletedRequests([]);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Failed to load past projects.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const totalCompleted = completedWorkspaces.length + completedRequests.length;

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Past Projects</h2>
          <p className="muted">
            Only completed projects and finished requests are shown here.
          </p>
        </div>
        <Link to="/freelancer/my-projects" className="btn btn-secondary btn-sm">
          View active projects
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="scope-result drift"
          style={{ marginBottom: '1rem' }}
        >
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {isLoading ? (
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
                  <article
                    key={req.id}
                    className="request-detail"
                    style={{ padding: '1rem 1.15rem' }}
                  >
                    <div className="req-item-top">
                      <strong>{req.title}</strong>
                      <span className="badge badge-status-completed">
                        completed
                      </span>
                    </div>
                    <p
                      className="muted"
                      style={{ fontSize: '0.82rem', margin: '0.3rem 0' }}
                    >
                      {req.field} · Client:{' '}
                      <strong>{req.client?.name || 'Client'}</strong>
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

          {completedWorkspaces.length > 0 && (
            <div>
              <h3 style={{ fontSize: '0.95rem', marginBottom: '0.65rem' }}>
                Completed Projects ({completedWorkspaces.length})
              </h3>
              <div className="grid-cards">
                {completedWorkspaces.map((ws) => (
                  <article
                    key={ws._id}
                    className="request-detail"
                    style={{ padding: '1rem 1.15rem' }}
                  >
                    <div className="req-item-top">
                      <strong>{ws.projectId?.title || 'Project'}</strong>
                      <span className="badge badge-status-completed">
                        completed
                      </span>
                    </div>
                    <p
                      className="muted"
                      style={{ fontSize: '0.82rem', margin: '0.3rem 0' }}
                    >
                      {ws.projectId?.clientInformation?.company ||
                        ws.projectId?.clientInformation?.name ||
                        'Client'}
                    </p>
                    <p style={{ fontSize: '0.85rem', margin: '0.35rem 0 0.75rem' }}>
                      Budget:{' '}
                      <strong>
                        ${Number(ws.agreementId?.finalBudget || 0).toLocaleString()}
                      </strong>
                    </p>
                    <Link
                      to={`/freelancer/my-projects/${ws._id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      View Summary
                    </Link>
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
