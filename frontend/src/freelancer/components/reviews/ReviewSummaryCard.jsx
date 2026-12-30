import StarRating from './StarRating.jsx';

const CATEGORY_LABELS = {
  workQuality: 'Work Quality',
  communication: 'Communication',
  timeliness: 'Timeliness',
  professionalism: 'Professionalism',
  technicalSkills: 'Technical Skills',
};

export default function ReviewSummaryCard({ summary }) {
  const {
    averageRating = 0,
    totalReviews = 0,
    categoryAverages = {},
    recentReviews = [],
  } = summary || {};

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Client Ratings & Reviews</h3>
          <p className="text-xs text-slate-500">
            Calculated strictly from verified submitted reviews
          </p>
        </div>

        {totalReviews > 0 && (
          <div className="text-right">
            <p className="text-2xl font-semibold text-slate-900">{averageRating.toFixed(1)}</p>
            <div className="flex items-center justify-end gap-1">
              <StarRating value={averageRating} readOnly size="sm" />
              <span className="text-xs text-slate-500">({totalReviews})</span>
            </div>
          </div>
        )}
      </div>

      {totalReviews === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm font-medium text-slate-700">No reviews yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Ratings from completed projects will appear here once submitted by clients.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {/* Category breakdown */}
          <div className="space-y-2.5">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
              const score = Number(categoryAverages[key] || 0);
              const pct = (score / 5) * 100;
              return (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{label}</span>
                    <span className="font-semibold text-slate-900">{score.toFixed(1)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent written reviews */}
          {recentReviews.length > 0 && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Recent Reviews
              </p>
              {recentReviews.map((review) => (
                <article key={review._id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {review.projectId?.title || 'Completed Project'}
                    </span>
                    <StarRating value={review.overallRating} readOnly size="sm" />
                  </div>
                  <p className="mt-1.5 text-slate-700">{review.comment}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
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
        </div>
      )}
    </section>
  );
}
