import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export default function ProjectHeader({ workspace, progress, deadlineInfo }) {
  const project = workspace.projectId;
  const agreement = workspace.agreementId;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/freelancer/my-projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-indigo-600 sm:text-sm"
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Back to My Projects
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            <Icon name="shieldCheck" className="h-3.5 w-3.5" />
            Approved Rev #{agreement?.revision || 1}
          </span>
          <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {workspace.status}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            {project?.title || 'Project Workspace'}
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Client: {project?.clientInformation?.company || project?.clientInformation?.name || '—'}
            {project?.category ? ` · ${project.category}` : ''}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-xs sm:gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-slate-500">Agreed Budget</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              ${Number(agreement?.finalBudget || 0).toLocaleString()} {agreement?.currency || 'USD'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-slate-500">Current Deadline</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {deadlineInfo?.currentDeadline
                ? new Date(deadlineInfo.currentDeadline).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <p className="text-slate-500">Task Progress</p>
            <p className="mt-0.5 font-semibold text-indigo-600">
              {progress?.percentage || 0}%
              <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                ({progress?.completedTasks || 0}/{progress?.totalTasks || 0})
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {progress?.totalTasks
              ? `${progress.completedTasks} of ${progress.totalTasks} tasks completed`
              : 'No tasks added yet'}
          </span>
          <span className="font-semibold text-indigo-600">{progress?.percentage || 0}% complete</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progress?.percentage || 0}%` }}
          />
        </div>
      </div>
    </section>
  );
}
