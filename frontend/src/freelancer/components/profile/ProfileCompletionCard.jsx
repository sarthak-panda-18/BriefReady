import Icon from '../common/Icons.jsx';

export default function ProfileCompletionCard({ completion }) {
  const {
    percentage = 0,
    completedSections = [],
    remainingSections = [],
    suggestions = [],
  } = completion || {};

  const barColor =
    percentage >= 80
      ? 'bg-emerald-500'
      : percentage >= 50
        ? 'bg-indigo-600'
        : 'bg-amber-500';

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Profile Completion</h3>
          <p className="text-xs text-slate-500">
            {completedSections.length} of {completedSections.length + remainingSections.length} sections complete
          </p>
        </div>
        <span className="text-2xl font-semibold text-slate-900">{percentage}%</span>
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Completed ({completedSections.length})
          </p>
          {completedSections.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">No sections completed yet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {completedSections.map((name) => (
                <li key={name} className="flex items-center gap-2 text-xs text-slate-700">
                  <Icon name="checkCircle" className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Remaining ({remainingSections.length})
          </p>
          {remainingSections.length === 0 ? (
            <p className="mt-2 text-xs text-emerald-700">All profile sections are complete!</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {remainingSections.map((name) => (
                <li key={name} className="flex items-center gap-2 text-xs text-slate-600">
                  <Icon name="clock" className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3.5">
          <p className="text-xs font-semibold text-slate-700">Suggestions to improve</p>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
            {suggestions.slice(0, 3).map((tip) => (
              <li key={tip}>• {tip}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
