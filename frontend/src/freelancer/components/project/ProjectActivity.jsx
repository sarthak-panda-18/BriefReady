export default function ProjectActivity({ activity = [] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">Project Activity Timeline</h3>
        <p className="text-xs text-slate-500">
          Chronological record derived directly from tasks, milestones, submissions, negotiations, and deadlines
        </p>
      </div>

      {activity.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500">No project activity recorded yet.</p>
      ) : (
        <ol className="space-y-4 border-l border-slate-200 pl-4">
          {activity.map((item) => (
            <li key={item.id} className="relative text-xs">
              <span
                className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-slate-900">{item.title}</p>
              {item.detail && <p className="mt-0.5 text-slate-600">{item.detail}</p>}
              <p className="mt-1 text-[11px] text-slate-400">
                {item.actor} ·{' '}
                {new Date(item.timestamp).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
