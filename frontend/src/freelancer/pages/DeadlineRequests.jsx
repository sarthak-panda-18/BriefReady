import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import DeadlineAlerts from '../components/deadlines/DeadlineAlerts.jsx';
import ExtensionHistory from '../components/deadlines/ExtensionHistory.jsx';
import ExtensionRequestForm from '../components/deadlines/ExtensionRequestForm.jsx';
import {
  fetchFreelancerDeadlineData,
  submitDeadlineExtension,
  withdrawDeadlineExtension,
} from '../services/deadlineService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const STATUS_BADGE = {
  ON_TRACK: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  APPROACHING: 'border-amber-200 bg-amber-50 text-amber-700',
  OVERDUE: 'border-rose-200 bg-rose-50 text-rose-700',
  COMPLETED: 'border-slate-200 bg-slate-100 text-slate-600',
};

export default function DeadlineRequests() {
  const { getAccessToken } = useFreelancerAuth();

  const [data, setData] = useState({ requests: [], workspaces: [], alerts: [], hasProfile: true });
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [selectedWs, setSelectedWs] = useState(null);
  const [toast, setToast] = useState(null);

  const loadData = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      setIsLoading(true);
      try {
        const res = await fetchFreelancerDeadlineData({ token, signal });
        setData(res?.data || { requests: [], workspaces: [], alerts: [], hasProfile: true });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load deadline data.' });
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

  const handleSubmitRequest = async (payload) => {
    if (!selectedWs) return false;
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await submitDeadlineExtension({ workspaceId: selectedWs.workspaceId, ...payload }, { token });
      setToast({
        type: 'success',
        message: 'Deadline extension request submitted and awaiting client approval.',
      });
      await loadData();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit extension request.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleWithdraw = async (id) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await withdrawDeadlineExtension(id, { token });
      setToast({ type: 'success', message: 'Extension request withdrawn.' });
      await loadData();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to withdraw request.' });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deadline Requests"
        description="Track project deadlines, alerts, and submit deadline extension requests for client approval."
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      <DeadlineAlerts alerts={data.alerts} />

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : data.workspaces.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="calendarClock" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No active project deadlines yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Launch a project workspace from an approved agreement to manage deadlines and extension requests.
          </p>
          <Link
            to="/freelancer/my-projects"
            className="mt-4 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Go to My Projects
          </Link>
        </div>
      ) : (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Project Deadlines
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {data.workspaces.map((ws) => {
              const info = ws.deadlineInfo;
              return (
                <article
                  key={ws.workspaceId}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-base font-semibold text-slate-900">{ws.projectTitle}</h4>
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[info.status] || STATUS_BADGE.ON_TRACK
                      }`}
                    >
                      {info.status.replaceAll('_', ' ')}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-slate-500">Original</p>
                      <p className="font-semibold text-slate-800">
                        {new Date(info.originalDeadline).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Current Approved</p>
                      <p className="font-semibold text-slate-900">
                        {new Date(info.currentDeadline).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={info.hasPendingExtension || ws.workspaceStatus === 'COMPLETED'}
                      onClick={() => setSelectedWs(ws)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {info.hasPendingExtension ? 'Extension Pending' : 'Request Extension'}
                    </button>
                    <Link
                      to={`/freelancer/my-projects/${ws.workspaceId}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Open Workspace
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <ExtensionHistory
        requests={data.requests}
        isBusy={isBusy}
        onWithdraw={handleWithdraw}
        showProjectTitle
      />

      {selectedWs && (
        <ExtensionRequestForm
          projectTitle={selectedWs.projectTitle}
          currentDeadline={selectedWs.deadlineInfo.currentDeadline}
          isBusy={isBusy}
          onClose={() => setSelectedWs(null)}
          onSubmit={handleSubmitRequest}
        />
      )}
    </div>
  );
}
