import { useState } from 'react';
import Icon from '../common/Icons.jsx';
import StarRating from './StarRating.jsx';

const FREELANCER_CATEGORIES = [
  { key: 'projectClarity', label: 'Project Clarity' },
  { key: 'communication', label: 'Communication' },
  { key: 'feedbackQuality', label: 'Feedback Quality' },
  { key: 'professionalism', label: 'Professionalism' },
  { key: 'paymentReliability', label: 'Payment Reliability' },
];

export default function ReviewForm({ project, isBusy, onClose, onSubmit }) {
  const [ratings, setRatings] = useState({
    projectClarity: 0,
    communication: 0,
    feedbackQuality: 0,
    professionalism: 0,
    paymentReliability: 0,
  });
  const [comment, setComment] = useState('');
  const [experienceFeedback, setExperienceFeedback] = useState('');
  const [error, setError] = useState('');

  const values = Object.values(ratings);
  const allRated = values.every((v) => v >= 1 && v <= 5);
  const previewAvg = allRated
    ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2)
    : '—';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!allRated) {
      setError('Please rate all 5 categories from 1 to 5 stars.');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Written review must be at least 10 characters.');
      return;
    }

    const ok = await onSubmit({
      projectId: project.projectId,
      reviewType: 'FREELANCER_TO_CLIENT',
      categoryRatings: ratings,
      comment: comment.trim(),
      experienceFeedback: experienceFeedback.trim(),
    });
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Review Client</h3>
            <p className="text-xs text-slate-500">
              {project.title} · {project.clientName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Close review form"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            {FREELANCER_CATEGORIES.map((cat) => (
              <div key={cat.key} className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-700">{cat.label}</span>
                <StarRating
                  label={cat.label}
                  value={ratings[cat.key]}
                  onChange={(val) => setRatings((prev) => ({ ...prev, [cat.key]: val }))}
                />
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs">
              <span className="font-semibold text-slate-700">Calculated Overall Rating</span>
              <span className="font-semibold text-amber-600">{previewAvg} / 5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Overall Written Review <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback about working with this client..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Collaboration Experience (optional)
            </label>
            <textarea
              rows={2}
              value={experienceFeedback}
              onChange={(e) => setExperienceFeedback(e.target.value)}
              placeholder="Any additional notes about clarity, responsiveness, or workflow..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {isBusy ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
