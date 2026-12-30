import DeadlineAlerts from '../deadlines/DeadlineAlerts.jsx';

function fmt(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ProjectOverviewTab({
  workspace,
  progress,
  milestoneStats,
  deadlineInfo,
  alerts = [],
  negotiationData,
  activity = [],
  onNavigateTab,
}) {
  const project = workspace.projectId;
  const agreement = workspace.agreementId;

  return (
    <div className="space-y-6">
      <DeadlineAlerts alerts={alerts} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ['Total Tasks', progress?.totalTasks || 0, 'text-slate-900'],
          ['Completed', progress?.completedTasks || 0, 'text-emerald-700'],
          ['In Progress', progress?.inProgressTasks || 0, 'text-indigo-700'],
          ['In Review', progress?.inReviewTasks || 0, 'text-amber-700'],
          ['Milestones', `${milestoneStats?.completed || 0}/${milestoneStats?.total || 0}`, 'text-slate-900'],
        ].map(([label, value, tone]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-center shadow-xs">
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <p className={`mt-0.5 text-lg font-semibold ${tone}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h3 className="text-base font-semibold text-slate-900">Project Summary & Scope</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {agreement?.projectDescription || project?.description || 'No description provided.'}
            </p>

            <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Approved Scope (Read-only Baseline)
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {agreement?.finalScope || 'Matches approved agreement terms and project brief.'}
              </p>
            </div>

            {(agreement?.agreedDeliverables || project?.deliverables || []).length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Agreed Deliverables
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {(agreement?.agreedDeliverables || project?.deliverables).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">Recent Project Activity</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('activity')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all
              </button>
            </div>

            {activity.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No activity recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {activity.slice(0, 5).map((item) => (
                  <li key={item.id} className="py-2.5 text-xs">
                    <p className="font-medium text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-slate-500">
                      {item.detail} ·{' '}
                      {new Date(item.timestamp).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900">Key Details</h3>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Client</dt>
                <dd className="font-semibold text-slate-900">
                  {project?.clientInformation?.company || project?.clientInformation?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Agreed Budget</dt>
                <dd className="font-semibold text-slate-900">
                  ${Number(agreement?.finalBudget || 0).toLocaleString()} {agreement?.currency || 'USD'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Original Deadline</dt>
                <dd className="font-semibold text-slate-900">{fmt(deadlineInfo?.originalDeadline)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Current Approved Deadline</dt>
                <dd className="font-semibold text-indigo-700">{fmt(deadlineInfo?.currentDeadline)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Negotiation Status</dt>
                <dd className="font-semibold text-slate-900">
                  {negotiationData?.negotiation?.status?.replaceAll('_', ' ') || 'AGREED'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Latest Extension Request</dt>
                <dd className="font-semibold text-slate-900">
                  {deadlineInfo?.latestExtensionStatus || 'None'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="grid grid-cols-2 gap-2.5">
            {[
              ['tasks', 'Open Tasks'],
              ['ai', 'AI Assistant'],
              ['negotiations', 'Negotiations'],
              ['deadlines', 'Deadlines'],
              ['deliverables', 'Deliverables'],
              ['reviews', 'Reviews'],
            ].map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => onNavigateTab(tabId)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {label}
              </button>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
