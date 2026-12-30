import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export function formatBudget(budget, projectType) {
  if (!budget) return 'Budget TBD';
  const suffix = projectType === 'Hourly' ? '/hr' : '';
  return `$${Number(budget.min).toLocaleString()} – $${Number(budget.max).toLocaleString()}${suffix}`;
}

export function formatRelativeDate(dateString) {
  if (!dateString) return 'Recently';
  const date = new Date(dateString);
  const diffDays = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ProjectCard({ project, showMatch = false, hasApplied = false }) {
  const match = project.recommendation;
  const matchTone =
    match?.matchScore >= 70
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : match?.matchScore >= 40
        ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
        : 'border-slate-200 bg-slate-100 text-slate-600';

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
          {project.category}
        </span>

        <div className="flex items-center gap-1.5">
          {showMatch && match && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${matchTone}`}
              title={match.matchReason}
            >
              {match.matchScore}% match
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
              project.status === 'OPEN'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-slate-100 text-slate-600'
            }`}
          >
            {project.status}
          </span>
        </div>
      </div>

      <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900">
        {project.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
        {project.description}
      </p>

      {showMatch && match?.matchReason && (
        <p className="mt-2 text-xs font-medium text-indigo-600">{match.matchReason}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {(project.requiredSkills || []).slice(0, 5).map((skill) => {
          const isMatched =
            showMatch &&
            match?.matchedSkills?.some((s) => s.toLowerCase() === skill.toLowerCase());
          return (
            <span
              key={skill}
              className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                isMatched
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {skill}
            </span>
          );
        })}
        {(project.requiredSkills || []).length > 5 && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
            +{project.requiredSkills.length - 5}
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
        <div>
          <p className="text-slate-500">Budget</p>
          <p className="mt-0.5 font-semibold text-slate-900">
            {formatBudget(project.budget, project.projectType)}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Duration</p>
          <p className="mt-0.5 font-semibold text-slate-900">{project.duration}</p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="text-slate-500">Experience</p>
          <p className="mt-0.5 font-semibold text-slate-900">{project.experienceLevel}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span className="truncate">
          {project.clientInformation?.company || project.clientInformation?.name || 'Client'}
        </span>
        <span className="shrink-0">{formatRelativeDate(project.createdAt)}</span>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Link
          to={`/freelancer/discover/${project._id}`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-600"
        >
          View Details
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
        {hasApplied && (
          <span className="inline-flex shrink-0 items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs font-medium text-emerald-700">
            Applied
          </span>
        )}
      </div>
    </article>
  );
}
