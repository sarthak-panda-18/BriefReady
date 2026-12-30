import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import { STATUS_BADGE_MAP, statusLabel } from '../components/negotiations/ProposalCard.jsx';
import { fetchFreelancerNegotiations } from '../services/negotiationService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function Negotiations() {
  const { getAccessToken } = useFreelancerAuth();

  const [negotiations, setNegotiations] = useState([]);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    setIsLoading(true);
    fetchFreelancerNegotiations('current', { token, signal: controller.signal })
      .then((res) => {
        setNegotiations(res?.data?.negotiations || []);
        setHasProfile(Boolean(res?.data?.hasProfile));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Failed to load negotiations.');
        }
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [getAccessToken]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Negotiations"
        description="Manage active budget and deadline discussions, counteroffers, and final agreements."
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

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : !hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No freelancer profile yet</p>
          <p className="mt-1 text-xs text-slate-500">Create your profile to submit proposals and start negotiations.</p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : negotiations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Icon name="handshake" className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No negotiations started yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Open a submitted proposal from My Proposals to begin negotiating budget, deadlines, and final terms.
          </p>
          <Link
            to="/freelancer/my-proposals"
            className="mt-4 inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            View My Proposals
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {negotiations.map((neg) => (
            <article
              key={neg._id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-slate-900">
                    {neg.projectId?.title || 'Project'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Client: {neg.projectId?.clientInformation?.company || neg.projectId?.clientInformation?.name || '—'}
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    STATUS_BADGE_MAP[neg.status] || STATUS_BADGE_MAP.ACTIVE
                  }`}
                >
                  {statusLabel(neg.status)}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-xs">
                <div>
                  <p className="text-slate-500">Proposal Budget</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    ${Number(neg.proposalId?.proposedBudget || 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Revisions</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{neg.currentRevision}</p>
                </div>
                <div>
                  <p className="text-slate-500">Updated</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {new Date(neg.updatedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <Link
                to={`/freelancer/negotiations/${neg._id}`}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Open Workspace
                <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
