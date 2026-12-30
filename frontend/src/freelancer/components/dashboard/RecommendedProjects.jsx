import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

export default function RecommendedProjects({ projects }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Recommended Projects</h3>
          <p className="text-xs text-slate-500">Matched sample briefs for your skill set</p>
        </div>
        <Link
          to="/freelancer/discover"
          className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 transition-colors hover:text-indigo-700"
        >
          View all
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((project) => (
          <article
            key={project.id}
            className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-sm"
          >
            <h4 className="text-sm font-semibold text-slate-900">{project.title}</h4>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
              {project.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {project.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                >
                  {skill}
                </span>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
              <div>
                <p className="text-slate-500">Budget</p>
                <p className="mt-0.5 font-semibold text-slate-900">{project.budgetRange}</p>
              </div>
              <div>
                <p className="text-slate-500">Duration</p>
                <p className="mt-0.5 font-semibold text-slate-900">{project.duration}</p>
              </div>
            </div>

            <Link
              to="/freelancer/discover"
              className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              View Details
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
