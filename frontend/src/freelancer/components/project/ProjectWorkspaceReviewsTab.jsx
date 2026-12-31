import { useState } from 'react';
import Icon from '../common/Icons.jsx';
import StarRating from '../reviews/StarRating.jsx';
import ReviewForm from '../reviews/ReviewForm.jsx';
import { submitReview } from '../../services/reviewService.js';

export default function ProjectWorkspaceReviewsTab({
  workspace,
  progress,
  reviews = [],
  token,
  onReviewSubmitted,
  onNotify,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const project = workspace.projectId;
  const projectId = String(project?._id || workspace.projectId || '');
  const clientName =
    project?.clientInformation?.company || project?.clientInformation?.name || 'Client';

  const submittedReview = reviews.find((r) => r.reviewType === 'FREELANCER_TO_CLIENT') || null;
  const receivedReview = reviews.find((r) => r.reviewType === 'CLIENT_TO_FREELANCER') || null;

  const isCompleted = workspace.status === 'COMPLETED';
  const canReview = isCompleted && workspace.agreementId?.status === 'AGREED' && !submittedReview;

  const handleSubmit = async (payload) => {
    setIsBusy(true);
    try {
      await submitReview(payload, { token });
      onNotify?.({
        type: 'success',
        message: 'Review submitted for this project.',
      });
      await onReviewSubmitted?.();
      return true;
    } catch (err) {
      onNotify?.({ type: 'error', message: err.message || 'Failed to submit review.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Freelancer -> Client review */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Your Review of the Client</h3>
            <p className="text-xs text-slate-500">
              {project?.title || 'Project'} · {clientName}
            </p>
          </div>
          {canReview && (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Write Review
            </button>
          )}
        </div>

        {submittedReview ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-emerald-800">Review Submitted</span>
              <div className="flex items-center gap-1.5">
                <StarRating value={submittedReview.overallRating} readOnly size="sm" />
                <span className="font-semibold text-slate-900">
                  {Number(submittedReview.overallRating).toFixed(1)} / 5
                </span>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-800">{submittedReview.comment}</p>
            {submittedReview.experienceFeedback && (
              <p className="mt-1.5 text-slate-600">
                Collaboration: {submittedReview.experienceFeedback}
              </p>
            )}
            <p className="mt-2 text-[11px] text-slate-500">
              Submitted{' '}
              {new Date(submittedReview.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
        ) : isCompleted ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <Icon name="star" className="mx-auto h-7 w-7 text-amber-500" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              This project is completed — ready for your review
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Share honest ratings on clarity, communication, feedback, professionalism, and payment reliability.
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              Write Client Review
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <Icon name="shieldCheck" className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              Review unlocks once the project is marked COMPLETED
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Current status: <span className="font-semibold text-slate-700">{workspace.status}</span> · Task progress:{' '}
              <span className="font-semibold text-indigo-600">{progress?.percentage || 0}%</span>{' '}
              ({progress?.completedTasks || 0}/{progress?.totalTasks || 0} tasks done)
            </p>
          </div>
        )}
      </section>

      {/* Right: Client -> Freelancer review */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
        <h3 className="text-base font-semibold text-slate-900">Client&apos;s Review of You</h3>
        <p className="text-xs text-slate-500">Feedback left by {clientName} for this project</p>

        {receivedReview ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <StarRating value={receivedReview.overallRating} readOnly size="sm" />
              <span className="font-semibold text-slate-900">
                {Number(receivedReview.overallRating).toFixed(1)} / 5
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-800">{receivedReview.comment}</p>
            <p className="mt-2 text-[11px] text-slate-500">
              Received{' '}
              {new Date(receivedReview.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </p>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <p className="text-xs font-medium text-slate-700">No client review yet</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Once the client submits feedback for this project, it will appear right here.
            </p>
          </div>
        )}
      </section>

      {formOpen && (
        <ReviewForm
          project={{ projectId, title: project?.title || 'Project', clientName }}
          isBusy={isBusy}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}
