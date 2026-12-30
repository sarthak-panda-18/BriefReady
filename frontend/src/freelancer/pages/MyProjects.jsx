import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import {
  createWorkspace,
  fetchFreelancerWorkspaces,
} from '../services/workspaceService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function MyProjects() {
  const navigate = useNavigate();
  const { getAccessToken } = useFreelancerAuth();

  const [filter, setFilter] = useState('ALL');
  const [workspaces, setWorkspaces] = useState([]);
  const [readyAgreements, setReadyAgreements] = useState([]);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [toast, setToast] = useState(null);

  const loadData = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      setIsLoading(true);
      try {
        const res = await fetchFreelancerWorkspaces('current', { token, signal });
        setWorkspaces(res?.data?.workspaces || []);
        setReadyAgreements(res?.data?.readyAgreements || []);
        setHasProfile(Boolean(res?.data?.hasProfile));
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load projects.' });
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

  const handleLaunchWorkspace = async (agreementId) => {
    setIsCreating(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      const res = await createWorkspace(agreementId, { token });
      const wsId = res?.data?.workspace?._id;
      if (wsId) {
        navigate(`/freelancer/my-projects/${wsId}`);
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to create workspace.' });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Projects"
        description="Open a project to manage its tasks, AI assistant, negotiations, deliverables, and reviews."
        actions={
          <Link
            to="/freelancer/my-proposals"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Icon name="fileText" className="h-4 w-4 text-indigo-600" />
            My Proposals
          </Link>
        }
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Agreed projects ready for workspace launch */}
      {readyAgreements.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Ready to Launch Workspace ({readyAgreements.length})
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {readyAgreements.map((ag) => (
              <article
                key={ag._id}
                className="flex flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-5"
              >
                <div>
                  <span className="inline-flex rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    AGREED · Rev #{ag.revision}
                  </span>
                  <h4 className="mt-2 text-base font-semibold text-slate-900">
                    {ag.projectId?.title || 'Project'}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Budget: ${Number(ag.finalBudget).toLocaleString()} {ag.currency} · Deadline:{' '}
                    {new Date(ag.finalDeadline).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isCreating}
                  onClick={() => handleLaunchWorkspace(ag._id)}
                  className="mt-4 inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isCreating ? 'Launching...' : 'Launch Project Workspace'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {!isLoading && workspaces.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['ALL', 'All', workspaces.length],
              ['ACTIVE', 'Active', workspaces.filter((w) => w.status === 'ACTIVE').length],
              ['COMPLETED', 'Completed', workspaces.filter((w) => w.status === 'COMPLETED').length],
            ].map(([val, label, count]) => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(val)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  filter === val
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    filter === val ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            {readyAgreements.length > 0 ? `${readyAgreements.length} ready to launch · ` : ''}
            {workspaces.length} total workspace{workspaces.length === 1 ? '' : 's'}
          </p>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : !hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No freelancer profile yet</p>
          <p className="mt-1 text-xs text-slate-500">Create your profile to start winning and managing projects.</p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : workspaces.length === 0 && readyAgreements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="briefcase" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No active project workspaces yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Browse projects to submit proposals, or check My Proposals to continue negotiations and launch workspaces.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/freelancer/discover"
              className="inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Discover Projects
            </Link>
            <Link
              to="/freelancer/my-proposals"
              className="inline-flex rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              View My Proposals
            </Link>
          </div>
        </div>
      ) : (
        workspaces.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {workspaces
              .filter((ws) => filter === 'ALL' || ws.status === filter)
              .map((ws) => (
              <article
                key={ws._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-slate-900">
                        {ws.projectId?.title || 'Project'}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {ws.projectId?.clientInformation?.company ||
                          ws.projectId?.clientInformation?.name ||
                          'Client'}
                        {ws.projectId?.category ? ` · ${ws.projectId.category}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {ws.status}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        {ws.progress?.completedTasks || 0}/{ws.progress?.totalTasks || 0} tasks
                      </span>
                      <span className="font-semibold text-indigo-600">
                        {ws.progress?.percentage || 0}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${ws.progress?.percentage || 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <span className="text-slate-500">Budget: </span>
                      <span className="font-semibold text-slate-900">
                        ${Number(ws.agreementId?.finalBudget || 0).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Due: </span>
                      <span className="font-semibold text-slate-900">
                        {ws.deadline
                          ? new Date(ws.deadline).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  to={`/freelancer/my-projects/${ws._id}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
                >
                  Open Workspace
                  <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>
        )
      )}
    </div>
  );
}
