import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';
import StatusBadge from '../common/StatusBadge.jsx';

export default function ActiveProjects({ projects }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Active Projects</h3>
          <p className="text-xs text-slate-500">Ongoing deliverables and completion progress</p>
        </div>
        <Link
          to="/freelancer/my-projects"
          className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
        >
          Manage
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100">
        {projects.map((project) => (
          <div key={project.id} className="py-4 first:pt-1 last:pb-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold text-slate-900">{project.title}</h4>
                <p className="mt-0.5 text-xs text-slate-500">Client: {project.client}</p>
              </div>
              <StatusBadge label={project.status} />
            </div>

            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Progress</span>
                <span className="font-semibold text-slate-900">{project.progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500">
              <Icon name="calendarClock" className="h-3.5 w-3.5 text-slate-400" />
              <span>Deadline: {project.deadline}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
