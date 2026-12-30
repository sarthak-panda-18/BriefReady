import { useState } from 'react';
import Icon from '../common/Icons.jsx';
import { STATUS_BADGE_MAP, statusLabel } from './ProposalCard.jsx';

export default function AgreementSummary({
  negotiation,
  agreement,
  isBusy,
  onCreateOrRevise,
  onApprove,
}) {
  const isLocked = agreement?.status === 'AGREED';
  const [showForm, setShowForm] = useState(false);

  const defaultBudget =
    agreement?.finalBudget ??
    negotiation?.agreedBudget?.amount ??
    negotiation?.proposalId?.proposedBudget ??
    '';

  const defaultDeadline = agreement?.finalDeadline
    ? new Date(agreement.finalDeadline).toISOString().split('T')[0]
    : negotiation?.agreedDeadline
      ? new Date(negotiation.agreedDeadline).toISOString().split('T')[0]
      : '';

  const [finalBudget, setFinalBudget] = useState(String(defaultBudget));
  const [finalDeadline, setFinalDeadline] = useState(defaultDeadline);
  const [finalScope, setFinalScope] = useState(agreement?.finalScope || '');
  const [deliverablesText, setDeliverablesText] = useState(
    (agreement?.agreedDeliverables || negotiation?.projectId?.deliverables || []).join('\n')
  );
  const [additionalTerms, setAdditionalTerms] = useState(agreement?.additionalTerms || '');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!Number(finalBudget) || Number(finalBudget) <= 0) {
      setFormError('Enter a valid final budget.');
      return;
    }
    if (!finalDeadline) {
      setFormError('Select a final deadline.');
      return;
    }
    const ok = await onCreateOrRevise({
      finalBudget: Number(finalBudget),
      currency: 'USD',
      finalDeadline,
      finalScope: finalScope.trim(),
      agreedDeliverables: deliverablesText
        .split('\n')
        .map((d) => d.trim())
        .filter(Boolean),
      additionalTerms: additionalTerms.trim(),
    });
    if (ok) setShowForm(false);
  };

  const freelancerApproved =
    agreement?.freelancerApproval?.status === 'APPROVED' &&
    agreement?.freelancerApproval?.revision === agreement?.revision;
  const clientApproved =
    agreement?.clientApproval?.status === 'APPROVED' &&
    agreement?.clientApproval?.revision === agreement?.revision;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Final Agreement</h3>
          <p className="text-xs text-slate-500">
            Both parties must approve the same revision to finalize
          </p>
        </div>
        {agreement && (
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              STATUS_BADGE_MAP[agreement.status] || STATUS_BADGE_MAP.PENDING_APPROVAL
            }`}
          >
            Rev #{agreement.revision} · {statusLabel(agreement.status)}
          </span>
        )}
      </div>

      {agreement ? (
        <div className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-slate-500">Final Budget</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                ${Number(agreement.finalBudget).toLocaleString()} {agreement.currency}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Final Deadline</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {new Date(agreement.finalDeadline).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          {agreement.finalScope && (
            <p className="text-slate-700">
              <span className="font-semibold">Scope:</span> {agreement.finalScope}
            </p>
          )}

          {agreement.agreedDeliverables?.length > 0 && (
            <div>
              <p className="font-semibold text-slate-700">Deliverables:</p>
              <ul className="mt-1 space-y-1 text-slate-600">
                {agreement.agreedDeliverables.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <p className="text-[11px] text-slate-500">Freelancer</p>
              <p className={`font-semibold ${freelancerApproved ? 'text-emerald-700' : 'text-amber-700'}`}>
                {freelancerApproved ? 'Approved' : 'Pending'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <p className="text-[11px] text-slate-500">Client</p>
              <p className={`font-semibold ${clientApproved ? 'text-emerald-700' : 'text-amber-700'}`}>
                {clientApproved ? 'Approved' : 'Pending'}
              </p>
            </div>
          </div>

          {isLocked ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
              <Icon name="shieldCheck" className="h-4 w-4 shrink-0" />
              Agreement finalized and locked. Project is ready for Phase 6 Work Management.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {!freelancerApproved && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onApprove(agreement._id)}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve Revision #{agreement.revision}
                </button>
              )}
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowForm((prev) => !prev)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {showForm ? 'Close Revision Form' : 'Revise Agreement Terms'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
          <p className="text-xs text-slate-600">No final agreement drafted yet.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="mt-2.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            Prepare Agreement Draft
          </button>
        </div>
      )}

      {!isLocked && showForm && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
          <p className="rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800">
            Saving a new revision resets both parties’ approvals so both sides must re-approve the updated terms.
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block font-medium text-slate-700">Final Budget ($)</label>
              <input
                type="number"
                min="1"
                value={finalBudget}
                onChange={(e) => setFinalBudget(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700">Final Deadline</label>
              <input
                type="date"
                value={finalDeadline}
                onChange={(e) => setFinalDeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-slate-700">Final Scope</label>
            <textarea
              rows={2}
              value={finalScope}
              onChange={(e) => setFinalScope(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700">Deliverables (one per line)</label>
            <textarea
              rows={3}
              value={deliverablesText}
              onChange={(e) => setDeliverablesText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700">Additional Terms</label>
            <input
              type="text"
              value={additionalTerms}
              onChange={(e) => setAdditionalTerms(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5"
            />
          </div>
          {formError && <p className="text-rose-600">{formError}</p>}
          <button
            type="submit"
            disabled={isBusy}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {agreement ? 'Save New Revision' : 'Create Agreement Draft'}
          </button>
        </form>
      )}
    </section>
  );
}
