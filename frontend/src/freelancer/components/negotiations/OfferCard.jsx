import { STATUS_BADGE_MAP, statusLabel } from './ProposalCard.jsx';

function formatOfferValue(offerType, value, currency = 'USD') {
  if (value === null || value === undefined || value === '') return '—';
  if (offerType === 'BUDGET') {
    return `$${Number(value).toLocaleString()} ${currency}`;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function OfferCard({ offer, isBusy, disabled, onRespond }) {
  // Freelancer can only respond to PENDING offers submitted by CLIENT
  const canRespond =
    !disabled && offer.status === 'PENDING' && offer.proposedBy === 'CLIENT';

  return (
    <article className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-900">
          Rev #{offer.revisionNumber} · {offer.offerType === 'BUDGET' ? 'Budget' : 'Deadline'} ({offer.proposedBy === 'CLIENT' ? 'Client' : 'Freelancer'})
        </span>
        <span
          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            STATUS_BADGE_MAP[offer.status] || STATUS_BADGE_MAP.PENDING
          }`}
        >
          {statusLabel(offer.status)}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div>
          <p className="text-slate-500">Previous</p>
          <p className="font-medium text-slate-700">
            {formatOfferValue(offer.offerType, offer.previousValue, offer.currency)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Proposed</p>
          <p className="font-semibold text-slate-900">
            {formatOfferValue(offer.offerType, offer.proposedValue, offer.currency)}
          </p>
        </div>
      </div>

      <p className="mt-2 text-slate-600">
        <span className="font-medium">Reason:</span> {offer.reason}
      </p>

      <p className="mt-1.5 text-[11px] text-slate-400">
        {new Date(offer.createdAt).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}
      </p>

      {canRespond && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRespond(offer._id, 'ACCEPT')}
            className="rounded-md bg-emerald-600 px-3 py-1 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Accept
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRespond(offer._id, 'REJECT')}
            className="rounded-md border border-rose-200 bg-white px-3 py-1 font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      )}
    </article>
  );
}
