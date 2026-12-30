import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/common/Icons.jsx';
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
          setPendingReviews((revData.eligibleProjects || []).filter((p) => !p.alreadyReviewed).length);
          setAvgRating(revData.receivedSummary?.averageRating || 0);
        }
        if (reqRes.status === 'fulfilled') {
          setRequestCount((reqRes.value?.requests || []).length);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [getAccessToken]);

  const activeWs = workspaces.filter((w) => w.status === 'ACTIVE');
  const completedWs = workspaces.filter((w) => w.status === 'COMPLETED');
  const firstName = (user?.name || 'Freelancer').split(' ')[0];

  const stats = [
    { label: 'Active Workspaces', value: activeWs.length, helper: `${readyCount} ready to launch`, icon: 'briefcase', tone: 'text-indigo-600 bg-indigo-50' },
    { label: 'Client Requests', value: requestCount, helper: 'Direct threads assigned', icon: 'messageSquare', tone: 'text-sky-600 bg-sky-50' },
    { label: 'Completed Projects', value: completedWs.length, helper: `${pendingReviews} awaiting your review`, icon: 'checkCircle', tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Client Rating', value: avgRating ? `${avgRating.toFixed(1)}★` : '—', helper: 'Verified client reviews', icon: 'star', tone: 'text-amber-600 bg-amber-50' },
  ];

  const quickActions = [
    { to: '/freelancer/my-projects', label: 'My Projects', desc: 'Tasks, AI, negotiations & reviews', icon: 'briefcase' },
    { to: '/freelancer/client-requests', label: 'Client Requests', desc: 'Reply to clients & price offers', icon: 'messageSquare' },
    { to: '/freelancer/discover', label: 'Discover Projects', desc: 'Browse matched open briefs', icon: 'compass' },
    { to: '/freelancer/ai-assistant', label: 'AI Assistant', desc: 'Analyze briefs & draft proposals', icon: 'sparkles' },
  ];

  return (
    <div className="space-y-6">
      {/* Crisp Hero Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-600">
              Freelancer Workspace
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              Welcome back, {firstName}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Manage every active project, client request, and review from one clean hub.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/freelancer/my-projects"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Icon name="briefcase" className="h-4 w-4" />
              Open Projects
            </Link>
            <Link
              to="/freelancer/discover"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Icon name="compass" className="h-4 w-4" />
              Discover
            </Link>
          </div>
        </div>
      </section>

      {/* Live 4-card KPI strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <article key={s.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                  {loading ? '—' : s.value}
                </p>
              </div>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
                <Icon name={s.icon} className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2.5 text-[11px] text-slate-500">{s.helper}</p>
          </article>
        ))}
      </section>

      {/* Bento Main Row: Live Projects + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Project Workspaces</h3>
              <p className="text-xs text-slate-500">Jump directly into tasks, AI chat, negotiations, and reviews</p>
            </div>
            <Link to="/freelancer/my-projects" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : workspaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No project workspaces yet</p>
              <Link to="/freelancer/discover" className="mt-3 inline-flex text-xs font-semibold text-indigo-600 hover:underline">
                Discover open projects →
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {workspaces.slice(0, 4).map((ws) => (
                <Link
                  key={ws._id}
                  to={`/freelancer/my-projects/${ws._id}`}
                  className="block rounded-xl border border-slate-200 p-4 transition-colors hover:border-indigo-300 hover:bg-slate-50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {ws.projectId?.title || 'Project'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ws.projectId?.clientInformation?.company || ws.projectId?.clientInformation?.name || 'Client'}
                        {ws.deadline
                          ? ` · Due ${new Date(ws.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-indigo-600">
                        {ws.progress?.percentage || 0}%
                      </span>
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {ws.status}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${ws.progress?.percentage || 0}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="space-y-3 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">Quick Navigation</h3>
            <div className="mt-3 space-y-2">
              {quickActions.map((act) => (
                <Link
                  key={act.to}
                  to={act.to}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-indigo-300 hover:bg-slate-50"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon name={act.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">{act.label}</p>
                    <p className="truncate text-[11px] text-slate-500">{act.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
