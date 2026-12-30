import Icon from '../common/Icons.jsx';
import { STATUS_BADGE_MAP, statusLabel } from './ProposalCard.jsx';

export default function ProposalDetails({ proposal, onClose }) {
  if (!proposal) return null;
  const project = proposal.projectId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                STATUS_BADGE_MAP[proposal.status] || STATUS_BADGE_MAP.PENDING
              }`}
            >
              {statusLabel(proposal.status)}
            </span>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">
              {project?.title || 'Proposal Details'}
            </h3>
            <p className="text-xs text-slate-500">
              Submitted{' '}
              {new Date(proposal.submittedAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close proposal details"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Proposed Budget</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              ${Number(proposal.proposedBudget).toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Estimated Duration</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{proposal.estimatedDuration}</p>
          </div>
          <div>
            <p className="text-slate-500">Client</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">
              {project?.clientInformation?.company || project?.clientInformation?.name || '—'}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Cover Letter
            </h4>
            <p className="mt-1.5 whitespace-pre-line text-slate-700">{proposal.coverLetter}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Proposed Approach
            </h4>
            <p className="mt-1.5 whitespace-pre-line text-slate-700">{proposal.proposedApproach}</p>
          </div>

          {proposal.relevantPortfolioProjects?.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Attached Portfolio
              </h4>
              <ul className="mt-1.5 space-y-1">
                {proposal.relevantPortfolioProjects.map((item, idx) => (
                  <li key={`${item.title}-${idx}`} className="text-xs text-slate-700">
                    • {item.title} ({item.verificationStatus})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <p className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Submitted proposal terms cannot be edited directly. To propose budget or deadline changes, create a recorded revision inside the Negotiation Workspace.
        </p>
      </div>
    </div>
  );
}
