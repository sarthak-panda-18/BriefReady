export default function ProgressTracker({ progress, milestoneStats }) {
  const {
    percentage = 0,
    totalTasks = 0,
    completedTasks = 0,
    inProgressTasks = 0,
    inReviewTasks = 0,
    pendingTasks = 0,
    formula = '(Completed Tasks / Total Tasks) × 100',
  } = progress || {};

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Project Progress</h3>
          <p className="text-xs text-slate-500">Formula: {formula}</p>
        </div>
        <span className="text-2xl font-semibold text-indigo-600">{percentage}%</span>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
        {[
          ['Total Tasks', totalTasks, 'text-slate-900'],
          ['Completed', completedTasks, 'text-emerald-700'],
          ['In Progress', inProgressTasks, 'text-indigo-700'],
          ['In Review', inReviewTasks, 'text-amber-700'],
          ['Pending', pendingTasks, 'text-slate-700'],
        ].map(([label, value, tone]) => (
          <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <p className={`mt-0.5 text-lg font-semibold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      {milestoneStats && (
        <p className="mt-3 text-xs text-slate-500">
          Milestones (tracked separately):{' '}
          <span className="font-semibold text-slate-700">
            {milestoneStats.completed}/{milestoneStats.total} completed
          </span>
        </p>
      )}
    </section>
  );
}
