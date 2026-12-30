import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader.jsx';
import Icon from '../components/common/Icons.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import ReviewForm from '../components/reviews/ReviewForm.jsx';
import ReviewSummaryCard from '../components/reviews/ReviewSummaryCard.jsx';
import StarRating from '../components/reviews/StarRating.jsx';
import {
  fetchFreelancerReviewOverview,
  submitReview,
} from '../services/reviewService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

export default function Reviews() {
  const { getAccessToken } = useFreelancerAuth();

  const [data, setData] = useState({
    hasProfile: true,
    eligibleProjects: [],
    submittedReviews: [],
    receivedSummary: { averageRating: 0, totalReviews: 0, categoryAverages: {}, recentReviews: [] },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const loadData = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      setIsLoading(true);
      try {
        const res = await fetchFreelancerReviewOverview({ token, signal });
        setData(
          res?.data || {
            hasProfile: false,
            eligibleProjects: [],
            submittedReviews: [],
            receivedSummary: { averageRating: 0, totalReviews: 0, categoryAverages: {}, recentReviews: [] },
          }
        );
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load reviews.' });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData]);

  const handleSubmitReview = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await submitReview(payload, { token });
      setToast({
        type: 'success',
        message: 'Review submitted successfully and saved to MongoDB.',
      });
      await loadData();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit review.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const pendingReviews = data.eligibleProjects.filter((p) => !p.alreadyReviewed);
  const completedReviewed = data.eligibleProjects.filter((p) => p.alreadyReviewed);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description="Rate clients after completed projects and view verified client ratings on your work."
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {isLoading ? (
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
          <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : !data.hasProfile ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">No freelancer profile yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create your profile to complete projects and exchange two-way reviews.
          </p>
          <Link
            to="/freelancer/profile"
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Go to My Profile
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: eligible, pending, and submitted freelancer->client reviews */}
          <div className="space-y-6 lg:col-span-7">
            {/* Pending / eligible completed projects */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Eligible for Review ({pendingReviews.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Only completed projects with an approved agreement are eligible
                  </p>
                </div>
              </div>

              {pendingReviews.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
                  <Icon name="star" className="mx-auto h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-700">No pending reviews</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Completed projects awaiting your review will appear here.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {pendingReviews.map((proj) => (
                    <article
                      key={proj.projectId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{proj.title}</p>
                        <p className="text-xs text-slate-500">Client: {proj.clientName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReviewTarget(proj)}
                        className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                      >
                        Write Review
                      </button>
                    </article>
                  ))}
                </div>
              )}

              {completedReviewed.length > 0 && (
                <p className="mt-3 text-xs text-emerald-700">
                  {completedReviewed.length} completed project(s) already reviewed by you.
                </p>
              )}
            </section>

            {/* Submitted reviews history */}
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Your Submitted Reviews ({data.submittedReviews.length})
              </h3>
              <p className="text-xs text-slate-500">Reviews you have given to clients</p>

              {data.submittedReviews.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  You have not submitted any client reviews yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.submittedReviews.map((review) => (
                    <article key={review._id} className="rounded-lg border border-slate-200 p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {review.projectId?.title || 'Completed Project'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <StarRating value={review.overallRating} readOnly size="sm" />
                          <span className="font-semibold text-slate-700">
                            {Number(review.overallRating).toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-slate-700">{review.comment}</p>
                      {review.experienceFeedback && (
                        <p className="mt-1 text-slate-500">
                          Collaboration: {review.experienceFeedback}
                        </p>
                      )}
                      <p className="mt-2 text-[11px] text-slate-400">
                        Submitted{' '}
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right column: received client ratings summary */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <ReviewSummaryCard summary={data.receivedSummary} />
            </div>
          </div>
        </div>
      )}

      {reviewTarget && (
        <ReviewForm
          project={reviewTarget}
          isBusy={isBusy}
          onClose={() => setReviewTarget(null)}
          onSubmit={handleSubmitReview}
        />
      )}
    </div>
  );
}
