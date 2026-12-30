import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function UpcomingDeadlines({ deadlines }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Upcoming Deadlines</h3>
          <p className="text-xs text-slate-500">Key milestones due soon</p>
        </div>
        <Link
          to="/freelancer/deadlines"
          className="text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
        >
          See all
        </Link>
      </div>

      <ul className="divide-y divide-slate-100">
        {deadlines.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1">
            <div className="flex min-w-0 items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <Icon name="clock" className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">{item.project}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {item.date} · {item.daysLeft}
                </p>
              </div>
            </div>
            <StatusBadge label={item.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}
