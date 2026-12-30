import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../common/Icons.jsx';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50';

export default function ProposalForm({
  project,
  freelancerProfile,
  existingProposal,
  isSubmitting,
  error,
  onSubmit,
}) {
  const [coverLetter, setCoverLetter] = useState('');
  const [proposedBudget, setProposedBudget] = useState(
    project?.budget?.min ? String(project.budget.min) : ''
  );
  const [estimatedDuration, setEstimatedDuration] = useState(project?.duration || '');
  const [proposedApproach, setProposedApproach] = useState('');
  const [selectedPortfolioIds, setSelectedPortfolioIds] = useState([]);
  const [localError, setLocalError] = useState('');

  if (existingProposal) {
    return (
      <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <h3 className="text-sm font-semibold text-emerald-900">Proposal Submitted</h3>
            <p className="mt-1 text-xs text-emerald-800">
              You have already applied to this project with status{' '}
              <span className="font-semibold">{existingProposal.status}</span>.
            </p>
            <div className="mt-3 space-y-1 text-xs text-emerald-900">
              <p>Proposed budget: ${Number(existingProposal.proposedBudget).toLocaleString()}</p>
              <p>Estimated duration: {existingProposal.estimatedDuration}</p>
            </div>
            <Link
              to="/freelancer/my-proposals"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline hover:text-emerald-900"
            >
              View in My Proposals
              <Icon name="arrowRight" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!freelancerProfile) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-amber-900">Profile Required</h3>
        <p className="mt-1 text-xs leading-relaxed text-amber-800">
          Create your freelancer profile before submitting a proposal so clients can review your skills and portfolio.
        </p>
        <Link
          to="/freelancer/profile"
          className="mt-3 inline-flex items-center rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-amber-700"
        >
          Create My Profile
        </Link>
      </section>
    );
  }

  const togglePortfolioItem = (id) => {
    setSelectedPortfolioIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    if (coverLetter.trim().length < 20) {
      setLocalError('Cover letter must be at least 20 characters.');
      return;
    }
    const budgetNum = Number(proposedBudget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      setLocalError('Enter a valid proposed budget greater than 0.');
      return;
    }
    if (!estimatedDuration.trim()) {
      setLocalError('Estimated completion time is required.');
      return;
    }
    if (proposedApproach.trim().length < 10) {
      setLocalError('Proposed approach must be at least 10 characters.');
      return;
    }

    onSubmit({
      projectId: project._id,
      freelancerId: freelancerProfile._id,
      coverLetter: coverLetter.trim(),
      proposedBudget: budgetNum,
      estimatedDuration: estimatedDuration.trim(),
      proposedApproach: proposedApproach.trim(),
      relevantPortfolioProjects: selectedPortfolioIds.map((id) => ({ portfolioItemId: id })),
    });
  };

  const portfolioItems = freelancerProfile.portfolio || [];
  const activeError = localError || error;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="text-base font-semibold text-slate-900">Submit Proposal</h3>
      <p className="mt-0.5 text-xs text-slate-500">
        Applying as <span className="font-medium text-slate-700">{freelancerProfile.personalInfo?.fullName}</span>
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="coverLetter" className="block text-xs font-medium text-slate-700">
            Cover Letter <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="coverLetter"
            rows={4}
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Introduce yourself and explain why you are a strong fit for this project..."
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="proposedBudget" className="block text-xs font-medium text-slate-700">
              Proposed Budget ($) <span className="text-rose-500">*</span>
            </label>
            <input
              id="proposedBudget"
              type="number"
              min="1"
              step="1"
              value={proposedBudget}
              onChange={(e) => setProposedBudget(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="estimatedDuration" className="block text-xs font-medium text-slate-700">
              Estimated Duration <span className="text-rose-500">*</span>
            </label>
            <input
              id="estimatedDuration"
              type="text"
              value={estimatedDuration}
              onChange={(e) => setEstimatedDuration(e.target.value)}
              placeholder="e.g. 2–3 weeks"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="proposedApproach" className="block text-xs font-medium text-slate-700">
            Proposed Approach <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="proposedApproach"
            rows={3}
            value={proposedApproach}
            onChange={(e) => setProposedApproach(e.target.value)}
            placeholder="Outline your key steps, tools, and milestones to complete this work..."
            className={INPUT_CLASS}
          />
        </div>

        {portfolioItems.length > 0 && (
          <div>
            <p className="block text-xs font-medium text-slate-700">
              Attach Relevant Portfolio Projects (optional)
            </p>
            <div className="mt-2 space-y-2">
              {portfolioItems.map((item) => {
                const checked = selectedPortfolioIds.includes(item._id);
                return (
                  <label
                    key={item._id}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      checked
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePortfolioItem(item._id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="flex-1 truncate font-medium">{item.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {activeError && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {activeError}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Submitting Proposal...' : 'Submit Proposal'}
        </button>
      </form>
    </section>
  );
}
