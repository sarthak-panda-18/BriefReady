import Icon from '../common/Icons.jsx';

const EVENT_ICON = {
  invitation: { icon: 'mail', style: 'bg-indigo-50 text-indigo-600' },
  proposal: { icon: 'fileText', style: 'bg-amber-50 text-amber-600' },
  task: { icon: 'checkCircle', style: 'bg-emerald-50 text-emerald-600' },
  feedback: { icon: 'messageSquare', style: 'bg-slate-100 text-slate-600' },
};

export default function RecentActivity({ activities }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">Recent Activity</h3>
        <p className="text-xs text-slate-500">Latest updates across your workspace</p>
      </div>

      <ol className="relative space-y-5">
        {activities.map((activity, index) => {
          const visual = EVENT_ICON[activity.type] || EVENT_ICON.feedback;
          const isLast = index === activities.length - 1;

          return (
            <li key={activity.id} className="relative flex gap-3.5">
              {!isLast && (
                <span
                  className="absolute left-4 top-8 -bottom-5 w-px bg-slate-200"
                  aria-hidden="true"
                />
              )}
              <div
                className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${visual.style}`}
              >
                <Icon name={visual.icon} className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{activity.detail}</p>
                <p className="mt-1 text-[11px] text-slate-400">{activity.time}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
