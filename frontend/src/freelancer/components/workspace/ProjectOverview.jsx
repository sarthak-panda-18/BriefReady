import Icon from '../common/Icons.jsx';

export default function ProjectOverview({ workspace, upcomingDeadlines = [] }) {
  const project = workspace.projectId;
  const agreement = workspace.agreementId;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            <Icon name="shieldCheck" className="h-3.5 w-3.5" />
            Approved Agreement Rev #{agreement?.revision || 1}
          </span>
          <h2 className="mt-2 text-xl font-semibold text-slate-900 sm:text-2xl">
            {project?.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Client: {project?.clientInformation?.company || project?.clientInformation?.name || '—'} ·{' '}
            Workspace status: <span className="font-semibold text-slate-700">{workspace.status}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
            <p className="text-slate-500">Agreed Budget</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              ${Number(agreement?.finalBudget || 0).toLocaleString()} {agreement?.currency || 'USD'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
            <p className="text-slate-500">Agreed Deadline</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {workspace.deadline
                ? new Date(workspace.deadline).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-600">
        {agreement?.projectDescription || project?.description}
      </p>

      {/* Locked approved scope */}
      <div className="mt-5 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
        <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Approved Scope (Read-only Baseline)
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
            {agreement?.finalScope || 'Matches the approved agreement terms and project description.'}
          </p>
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Agreed Deliverables
          </p>
          {(agreement?.agreedDeliverables || project?.deliverables || []).length > 0 ? (
            <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
              {(agreement?.agreedDeliverables || project?.deliverables).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">No deliverables listed.</p>
          )}
        </div>
      </div>

      {upcomingDeadlines.length > 0 && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Upcoming Deadlines
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {upcomingDeadlines.map((dl) => (
              <span
                key={`${dl.type}-${dl.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
              >
                <Icon name="clock" className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium">{dl.title}</span>
                <span className="text-slate-400">
                  ({dl.type} ·{' '}
                  {new Date(dl.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
