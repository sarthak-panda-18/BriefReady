const STATUS_BADGE = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-700',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
  WITHDRAWN: 'border-slate-200 bg-slate-100 text-slate-600',
};

function fmt(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ExtensionHistory({ requests = [], isBusy, onWithdraw, showProjectTitle = false }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div>
        <h3 className="text-base font-semibold text-slate-900">Extension Request History</h3>
        <p className="text-xs text-slate-500">Complete audit trail — prior requests are never deleted</p>
      </div>

      {requests.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">No deadline extension requests submitted yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((req) => (
            <article key={req._id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  {showProjectTitle && req.projectId?.title && (
                    <p className="text-sm font-semibold text-slate-900">{req.projectId.title}</p>
                  )}
                  <p className="text-slate-600">
                    Requested {fmt(req.requestedAt)} ·{' '}
                    <span className="font-medium text-slate-800">{fmt(req.previousDeadline)}</span>
                    {' → '}
                    <span className="font-semibold text-indigo-700">{fmt(req.requestedDeadline)}</span>
                  </p>
                </div>

                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    STATUS_BADGE[req.status] || STATUS_BADGE.PENDING
                  }`}
                >
                  {req.status}
                </span>
              </div>

              <p className="mt-2 text-slate-700">
                <span className="font-semibold">Reason:</span> {req.reason}
              </p>

              {req.additionalExplanation && (
                <p className="mt-1 text-slate-600">{req.additionalExplanation}</p>
              )}

              {req.status === 'REJECTED' && req.rejectionReason && (
                <p className="mt-2 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-rose-700">
                  <span className="font-semibold">Client rejection reason:</span> {req.rejectionReason}
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  {req.decidedAt ? `Decision date: ${fmt(req.decidedAt)}` : 'Awaiting client decision'}
                </span>
                {req.status === 'PENDING' && onWithdraw && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onWithdraw(req._id)}
                    className="font-medium text-rose-600 hover:underline disabled:opacity-50"
                  >
                    Withdraw Request
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
