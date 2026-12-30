import { useState } from 'react';
import OfferCard from './OfferCard.jsx';

export default function DeadlineNegotiation({
  offers,
  agreedDeadline,
  disabled,
  isBusy,
  onSubmitOffer,
  onRespondOffer,
}) {
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const deadlineOffers = offers.filter((o) => o.offerType === 'DEADLINE');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!date) {
      setError('Select a proposed deadline date.');
      return;
    }
    if (!reason.trim()) {
      setError('Provide a reason for this deadline proposal.');
      return;
    }
    const ok = await onSubmitOffer({
      offerType: 'DEADLINE',
      proposedValue: date,
      reason: reason.trim(),
    });
    if (ok) {
      setDate('');
      setReason('');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Deadline Negotiation</h3>
          <p className="text-xs text-slate-500">Final deadline updates only after mutual approval</p>
        </div>
        {agreedDeadline && (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Agreed:{' '}
            {new Date(agreedDeadline).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        )}
      </div>

      {!disabled && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for deadline proposal"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 sm:col-span-2"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={isBusy}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 disabled:opacity-50"
          >
            Submit Deadline Proposal
          </button>
        </form>
      )}

      <div className="mt-4 space-y-2.5">
        {deadlineOffers.length === 0 ? (
          <p className="text-xs text-slate-500">No deadline proposals submitted yet.</p>
        ) : (
          [...deadlineOffers]
            .reverse()
            .map((offer) => (
              <OfferCard
                key={offer._id}
                offer={offer}
                isBusy={isBusy}
                disabled={disabled}
                onRespond={onRespondOffer}
              />
            ))
        )}
      </div>
    </section>
  );
}
