import { useState } from 'react';
import OfferCard from './OfferCard.jsx';

export default function BudgetNegotiation({
  offers,
  initialBudget,
  agreedBudget,
  disabled,
  isBusy,
  onSubmitOffer,
  onRespondOffer,
}) {
  const [amount, setAmount] = useState(initialBudget ? String(initialBudget) : '');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const budgetOffers = offers.filter((o) => o.offerType === 'BUDGET');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid budget amount.');
      return;
    }
    if (!reason.trim()) {
      setError('Provide a reason for this budget revision.');
      return;
    }
    const ok = await onSubmitOffer({
      offerType: 'BUDGET',
      proposedValue: num,
      currency: 'USD',
      reason: reason.trim(),
    });
    if (ok) {
      setReason('');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Budget Negotiation</h3>
          <p className="text-xs text-slate-500">Every revision is preserved permanently</p>
        </div>
        {agreedBudget?.amount && (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            Agreed: ${Number(agreedBudget.amount).toLocaleString()}
          </span>
        )}
      </div>

      {!disabled && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (USD)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for budget offer / counteroffer"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 sm:col-span-2"
            />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={isBusy}
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 disabled:opacity-50"
          >
            Submit Budget Offer
          </button>
        </form>
      )}

      <div className="mt-4 space-y-2.5">
        {budgetOffers.length === 0 ? (
          <p className="text-xs text-slate-500">No budget revisions submitted yet.</p>
        ) : (
          [...budgetOffers]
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
