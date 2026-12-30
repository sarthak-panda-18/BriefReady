import { useState } from 'react';
import Icon from '../common/Icons.jsx';

export default function ExtensionRequestForm({
  projectTitle,
  currentDeadline,
  isBusy,
  onClose,
  onSubmit,
}) {
  const [requestedDeadline, setRequestedDeadline] = useState('');
  const [reason, setReason] = useState('');
  const [additionalExplanation, setAdditionalExplanation] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!requestedDeadline) {
      setError('Select a requested new deadline.');
      return;
    }

    const reqDate = new Date(requestedDeadline);
    const curDate = new Date(currentDeadline);
    if (reqDate.getTime() <= curDate.getTime()) {
      setError('Requested deadline must be later than the current approved deadline.');
      return;
    }

    if (reason.trim().length < 10) {
      setError('Please provide a reason of at least 10 characters.');
      return;
    }

    const ok = await onSubmit({
      requestedDeadline,
      reason: reason.trim(),
      additionalExplanation: additionalExplanation.trim(),
    });
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Request Deadline Extension
            </h3>
            <p className="text-xs text-slate-500">{projectTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Close extension form"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-sm">
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Current approved deadline:{' '}
            <span className="font-semibold text-slate-900">
              {new Date(currentDeadline).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Requested New Deadline <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={requestedDeadline}
              onChange={(e) => setRequestedDeadline(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Reason for Extension <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain clearly why additional time is needed..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Additional Explanation (optional)
            </label>
            <textarea
              rows={2}
              value={additionalExplanation}
              onChange={(e) => setAdditionalExplanation(e.target.value)}
              placeholder="Any supporting context or revised plan..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <p className="text-[11px] text-slate-500">
            Requests are saved as <strong>PENDING</strong> and require authorized client approval before the project deadline changes.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isBusy ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
