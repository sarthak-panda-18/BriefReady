import Icon from '../common/Icons.jsx';

const DEADLINE_STATUS_STYLES = {
  ON_TRACK: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  APPROACHING: 'border-amber-200 bg-amber-50 text-amber-700',
  OVERDUE: 'border-rose-200 bg-rose-50 text-rose-700',
  COMPLETED: 'border-slate-200 bg-slate-100 text-slate-700',
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function DeadlineOverview({
  deadlineInfo,
  canRequestExtension,
  onRequestClick,
}) {
  if (!deadlineInfo) return null;

  const badge =
    DEADLINE_STATUS_STYLES[deadlineInfo.status] || DEADLINE_STATUS_STYLES.ON_TRACK;

  const daysText =
    deadlineInfo.daysRemaining === null
      ? '—'
      : deadlineInfo.daysRemaining < 0
        ? `${Math.abs(deadlineInfo.daysRemaining)} day(s) overdue`
        : deadlineInfo.daysRemaining === 0
          ? 'Due today'
          : `${deadlineInfo.daysRemaining} day(s) left`;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Deadline Overview</h3>
          <p className="text-xs text-slate-500">
            Original agreed deadline is preserved even after approved extensions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
            {deadlineInfo.status.replaceAll('_', ' ')}
          </span>
          {canRequestExtension && (
            <button
              type="button"
              disabled={deadlineInfo.hasPendingExtension}
              onClick={onRequestClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Icon name="calendarClock" className="h-3.5 w-3.5" />
              {deadlineInfo.hasPendingExtension ? 'Request Pending' : 'Request Extension'}
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Original Agreed Deadline</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {formatDate(deadlineInfo.originalDeadline)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Current Approved Deadline</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {formatDate(deadlineInfo.currentDeadline)}
          </p>
          {deadlineInfo.wasExtended && (
            <p className="mt-0.5 text-[10px] font-medium text-emerald-700">Extended</p>
          )}
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Remaining Time</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{daysText}</p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
          <p className="text-[11px] font-medium text-slate-500">Extension Requests</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {deadlineInfo.extensionRequestCount}
            {deadlineInfo.latestExtensionStatus && (
              <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                (Latest: {deadlineInfo.latestExtensionStatus})
              </span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
