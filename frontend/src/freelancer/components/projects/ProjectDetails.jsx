import Icon from '../common/Icons.jsx';
import { formatBudget, formatRelativeDate } from './ProjectCard.jsx';

export default function ProjectDetails({ project }) {
  const brief = project.structuredBrief;
  const hasApprovedBrief = brief && brief.status === 'approved';
  const match = project.recommendation;

  return (
    <div className="space-y-6">
      {/* Overview header card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {project.category}
          </span>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            {project.status}
          </span>
          {match && match.matchScore > 0 && (
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              {match.matchScore}% match
            </span>
          )}
        </div>

        <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {project.title}
        </h2>

        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {project.description}
        </p>

        {match?.matchReason && (
          <p className="mt-3 text-xs font-medium text-indigo-600">Match reason: {match.matchReason}</p>
        )}

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Budget ({project.projectType})</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {formatBudget(project.budget, project.projectType)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Expected Duration</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{project.duration}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Experience Level</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{project.experienceLevel}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Posted</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {formatRelativeDate(project.createdAt)}
            </p>
          </div>
        </div>
      </section>

      {/* Required skills */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="text-base font-semibold text-slate-900">Required Skills</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {(project.requiredSkills || []).map((skill) => {
            const isMatched = match?.matchedSkills?.some(
              (s) => s.toLowerCase() === skill.toLowerCase()
            );
            return (
              <span
                key={skill}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                  isMatched
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {isMatched && <Icon name="checkCircle" className="h-3.5 w-3.5" />}
                {skill}
              </span>
            );
          })}
        </div>
      </section>

      {/* Requirements & Deliverables */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="text-base font-semibold text-slate-900">Project Requirements</h3>
          {project.requirements?.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {project.requirements.map((req) => (
                <li key={req} className="flex items-start gap-2 text-sm text-slate-600">
                  <Icon name="checkCircle" className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No detailed requirements listed.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="text-base font-semibold text-slate-900">Expected Deliverables</h3>
          {project.deliverables?.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {project.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                  <Icon name="fileText" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No deliverables specified.</p>
          )}
        </section>
      </div>

      {/* Timeline */}
      {project.timeline?.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h3 className="text-base font-semibold text-slate-900">Proposed Timeline</h3>
          <ol className="mt-4 space-y-4">
            {project.timeline.map((milestone, idx) => (
              <li key={`${milestone.title}-${idx}`} className="flex gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                  {idx + 1}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{milestone.title}</p>
                    {milestone.due && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {milestone.due}
                      </span>
                    )}
                  </div>
                  {milestone.description && (
                    <p className="mt-0.5 text-xs text-slate-600">{milestone.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* BriefReady AI Structured Brief */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="text-base font-semibold text-slate-900">BriefReady Project Brief</h3>

        {!hasApprovedBrief ? (
          <div className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
            <p className="text-sm font-medium text-slate-800">
              Structured AI brief unavailable for this project
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              An approved BriefReady requirement-analysis brief has not been generated for this project yet. Once integrated with the client-side AI brief module, confirmed requirements, unclear points, missing info, clarification questions, and the deliverables checklist will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[
              ['Confirmed Requirements', brief.confirmedRequirements],
              ['Unclear Requirements', brief.unclearRequirements],
              ['Missing Information', brief.missingInformation],
              ['Clarification Questions', brief.clarificationQuestions],
              ['Deliverables Checklist', brief.deliverablesChecklist],
            ].map(([label, items]) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
                {items?.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {items.map((entry) => (
                      <li key={entry}>• {entry}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-400">None listed</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Client info */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h3 className="text-base font-semibold text-slate-900">Client Information</h3>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Contact</p>
            <p className="font-medium text-slate-900">{project.clientInformation?.name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Company</p>
            <p className="font-medium text-slate-900">{project.clientInformation?.company || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Location</p>
            <p className="font-medium text-slate-900">{project.clientInformation?.location || '—'}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
