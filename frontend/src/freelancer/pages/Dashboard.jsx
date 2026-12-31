import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatedNumber } from '../../components/MotionPrimitives.jsx';
import { ArrowRightIcon, PlusIcon } from '../../components/Icons.jsx';
import { fetchFreelancerWorkspaces } from '../services/workspaceService.js';
import { fetchFreelancerReviewOverview } from '../services/reviewService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function Dashboard() {
  const { user, getAccessToken } = useFreelancerAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [readyCount, setReadyCount] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0);
  const [requestCount, setRequestCount] = useState(0);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    Promise.allSettled([
      fetchFreelancerWorkspaces('current', { token, signal: controller.signal }),
      fetchFreelancerReviewOverview({ token, signal: controller.signal }),
      fetch('/api/requests', { credentials: 'include', signal: controller.signal }).then((r) => r.json()),
    ])
      .then(([wsRes, revRes, reqRes]) => {
        if (wsRes.status === 'fulfilled') {
          setWorkspaces(wsRes.value?.data?.workspaces || []);
          setReadyCount((wsRes.value?.data?.readyAgreements || []).length);
        }
        if (revRes.status === 'fulfilled') {
          const revData = revRes.value?.data || {};
          setPendingReviews(
            (revData.eligibleProjects || []).filter((p) => !p.alreadyReviewed).length
          );
          setAvgRating(revData.receivedSummary?.averageRating || 0);
        }
        if (reqRes.status === 'fulfilled') {
          const list = reqRes.value?.requests || [];
          setRequestCount(
            list.filter((r) => ['assigned', 'negotiating', 'in_progress'].includes(r.status)).length
          );
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [getAccessToken]);

  const activeWs = workspaces.filter((w) => w.status === 'ACTIVE');
  const completedWs = workspaces.filter((w) => w.status === 'COMPLETED');

  return (
    <section className="section-animate">
      <div className="section-header">
        <div>
          <h2>Overview</h2>
          <p className="muted">
            {user?.name || 'Freelancer'} · Freelancer workspace
          </p>
        </div>
        <Link to="/freelancer/discover" className="btn btn-primary btn-sm">
          <PlusIcon width={14} height={14} />
          Discover projects
        </Link>
      </div>

      <div className="overview-grid-5">
        <div className="kpi-card">
          <span className="kpi-label">Active workspaces</span>
          <strong className="kpi-value">
            <AnimatedNumber value={loading ? 0 : activeWs.length} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ready to launch</span>
          <strong className="kpi-value">
            <AnimatedNumber value={loading ? 0 : readyCount} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active requests</span>
          <strong className="kpi-value">
            <AnimatedNumber value={loading ? 0 : requestCount} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Completed</span>
          <strong className="kpi-value">
            <AnimatedNumber value={loading ? 0 : completedWs.length} />
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Pending reviews</span>
          <strong className="kpi-value">
            <AnimatedNumber value={loading ? 0 : pendingReviews} />
          </strong>
        </div>
      </div>

      <div className="overview-split">
        <div className="card">
          <div className="snapshot-head">
            <h3>Quick actions</h3>
            <Link to="/freelancer/my-projects" className="btn btn-secondary btn-sm">
              View all <ArrowRightIcon width={14} height={14} />
            </Link>
          </div>
          <div className="grid-cards" style={{ marginTop: '0.75rem' }}>
            <Link
              to="/freelancer/my-projects"
              className="request-item"
              style={{ display: 'block', textDecoration: 'none' }}
            >
              <div className="req-item-top">
                <strong>My Projects</strong>
              </div>
              <p className="muted req-sub">
                Tasks, AI assistant, negotiations &amp; reviews
              </p>
            </Link>
            <Link
              to="/freelancer/client-requests"
              className="request-item"
              style={{ display: 'block', textDecoration: 'none' }}
            >
              <div className="req-item-top">
                <strong>Client Requests</strong>
              </div>
              <p className="muted req-sub">
                Stages, communication &amp; activity
              </p>
            </Link>
            <Link
              to="/freelancer/past-projects"
              className="request-item"
              style={{ display: 'block', textDecoration: 'none' }}
            >
              <div className="req-item-top">
                <strong>Past Projects</strong>
              </div>
              <p className="muted req-sub">
                Completed projects &amp; finished requests
              </p>
            </Link>
            <Link
              to="/freelancer/ai-assistant"
              className="request-item"
              style={{ display: 'block', textDecoration: 'none' }}
            >
              <div className="req-item-top">
                <strong>AI Assistant</strong>
              </div>
              <p className="muted req-sub">
                Analyze briefs &amp; draft proposals
              </p>
            </Link>
          </div>
        </div>

        <div className="card">
          <div className="snapshot-head">
            <h3>Rating &amp; reputation</h3>
          </div>
          <div style={{ padding: '0.5rem 0' }}>
            <p className="kpi-value" style={{ margin: 0 }}>
              {avgRating ? `${avgRating.toFixed(1)} ★` : '—'}
            </p>
            <p className="muted" style={{ fontSize: '0.84rem', marginTop: '0.35rem' }}>
              Verified average rating from completed client reviews.
            </p>
            <Link
              to="/freelancer/reviews"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '0.75rem' }}
            >
              View reviews
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
