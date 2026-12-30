import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export const STATUS_BADGE_MAP = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  UNDER_REVIEW: 'border-sky-200 bg-sky-50 text-sky-700',
  NEGOTIATING: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  SHORTLISTED: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  ACCEPTED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
  WITHDRAWN: 'border-slate-200 bg-slate-100 text-slate-600',
  ACTIVE: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  AWAITING_FREELANCER: 'border-amber-200 bg-amber-50 text-amber-700',
  AWAITING_CLIENT: 'border-sky-200 bg-sky-50 text-sky-700',
  AGREEMENT_PENDING: 'border-purple-200 bg-purple-50 text-purple-700',
  AGREED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  CLOSED: 'border-slate-200 bg-slate-100 text-slate-600',
  CANCELLED: 'border-rose-200 bg-rose-50 text-rose-700',
  SUPERSEDED: 'border-slate-200 bg-slate-100 text-slate-500',
  PENDING_APPROVAL: 'border-purple-200 bg-purple-50 text-purple-700',
};

export function statusLabel(status) {
  return String(status || '').replaceAll('_', ' ');
}

export default function ProposalCard({
  proposal,
  onViewDetails,
  onStartNegotiation,
  onWithdraw,
  isBusy,
}) {
  const project = proposal.projectId;
  const negotiation = proposal.negotiation;
  const canWithdraw = ['PENDING', 'UNDER_REVIEW'].includes(proposal.status);
  const canStartNegotiation =
    !negotiation && !['REJECTED', 'WITHDRAWN', 'ACCEPTED'].includes(proposal.status);

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-slate-900">
            {project?.title || 'Unavailable project'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Client: {project?.clientInformation?.company || project?.clientInformation?.name || '—'}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            STATUS_BADGE_MAP[proposal.status] || STATUS_BADGE_MAP.PENDING
          }`}
        >
          {statusLabel(proposal.status)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 text-xs sm:grid-cols-3">
        <div>
          <p className="text-slate-500">Proposed Budget</p>
          <p className="mt-0.5 font-semibold text-slate-900">
            ${Number(proposal.proposedBudget).toLocaleString()}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Est. Duration</p>
          <p className="mt-0.5 font-semibold text-slate-900">{proposal.estimatedDuration}</p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="text-slate-500">Submitted</p>
          <p className="mt-0.5 font-semibold text-slate-900">
            {new Date(proposal.submittedAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>

      {proposal.latestClientResponse && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-semibold">Latest client response:</span> {proposal.latestClientResponse}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onViewDetails(proposal)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          View Details
        </button>

        {negotiation?._id ? (
          <Link
            to={`/freelancer/negotiations/${negotiation._id}`}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Open Negotiation
            <Icon name="arrowRight" className="h-3.5 w-3.5" />
          </Link>
        ) : (
          canStartNegotiation && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStartNegotiation(proposal._id)}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 disabled:opacity-50"
            >
              Open Negotiation
            </button>
          )
        )}

        {canWithdraw && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onWithdraw(proposal._id)}
            className="ml-auto rounded-lg px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            Withdraw
          </button>
        )}
      </div>
    </article>
  );
}
