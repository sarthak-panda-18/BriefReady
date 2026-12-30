import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';
import ProjectCard from './ProjectCard.jsx';

export default function RecommendedProjects({
  projects,
  hasProfile,
  isLoading,
  appliedProjectIds,
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Recommended for You</h3>
          <p className="text-xs text-slate-500">
            Scored transparently from your saved skills (70%) and category interests (30%)
          </p>
        </div>
        {hasProfile && (
          <Link
            to="/freelancer/profile"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Update profile to refine matches
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : !hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <Icon name="user" className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-medium text-slate-800">
            Complete your profile to unlock personalized recommendations
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add your skills and areas of interest so BriefReady can rank matching projects for you.
          </p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-sm font-medium text-slate-800">
            No strong matches found for your current skills and interests yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try adding more skills or interests in your profile, or explore all open projects below.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project._id}
              project={project}
              showMatch
              hasApplied={appliedProjectIds.has(project._id)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
