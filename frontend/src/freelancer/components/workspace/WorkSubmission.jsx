import { useState } from 'react';
import { getFileDownloadUrl } from '../../services/workspaceService.js';

const BADGE_MAP = {
  SUBMITTED: 'border-sky-200 bg-sky-50 text-sky-700',
  UNDER_REVIEW: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  REVISION_REQUESTED: 'border-amber-200 bg-amber-50 text-amber-700',
  APPROVED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

export default function WorkSubmission({
  submissions,
  workspaceFiles,
  defaultDeliverables = [],
  isBusy,
  onSubmitWork,
  onResubmit,
}) {
  const [description, setDescription] = useState('');
  const [deliverablesText, setDeliverablesText] = useState(defaultDeliverables.join('\n'));
  const [selectedFileIds, setSelectedFileIds] = useState([]);
  const [error, setError] = useState('');

  const toggleFile = (id) => {
    setSelectedFileIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (description.trim().length < 10) {
      setError('Submission description must be at least 10 characters.');
      return;
    }
    const ok = await onSubmitWork({
      description: description.trim(),
      deliverables: deliverablesText
        .split('\n')
        .map((d) => d.trim())
        .filter(Boolean),
      attachmentIds: selectedFileIds,
    });
    if (ok) {
      setDescription('');
      setSelectedFileIds([]);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div>
        <h3 className="text-base font-semibold text-slate-900">Work Submissions</h3>
        <p className="text-xs text-slate-500">
          Submit completed deliverables for client review (status starts as SUBMITTED)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4 text-xs">
        <div>
          <label className="block font-medium text-slate-700">
            Submission Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize completed deliverables and any notes for the client..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label className="block font-medium text-slate-700">
            Related Deliverables (one per line)
          </label>
          <textarea
            rows={2}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900"
          />
        </div>

        {workspaceFiles.length > 0 && (
          <div>
            <p className="font-medium text-slate-700">Attach Uploaded Workspace Files</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {workspaceFiles.map((file) => {
                const checked = selectedFileIds.includes(file._id);
                return (
                  <label
                    key={file._id}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 ${
                      checked
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFile(file._id)}
                    />
                    <span className="max-w-[180px] truncate">{file.originalName}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {error && <p className="text-rose-600">{error}</p>}

        <button
          type="submit"
          disabled={isBusy}
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isBusy ? 'Submitting...' : 'Submit Work for Review'}
        </button>
      </form>

      {/* Submission history */}
      <div className="mt-5 space-y-3">
        {submissions.length === 0 ? (
          <p className="text-xs text-slate-500">No work submissions yet.</p>
        ) : (
          submissions.map((sub) => (
            <article key={sub._id} className="rounded-lg border border-slate-200 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  Submission Rev #{sub.revisionNumber}
                </span>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    BADGE_MAP[sub.status] || BADGE_MAP.SUBMITTED
                  }`}
                >
                  {sub.status.replaceAll('_', ' ')}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-slate-700">{sub.description}</p>
              {sub.attachments?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {sub.attachments.map((f) => (
                    <a
                      key={f._id}
                      href={getFileDownloadUrl(f._id)}
                      className="rounded bg-slate-100 px-2 py-0.5 font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      {f.originalName}
                    </a>
                  ))}
                </div>
              )}
              {sub.clientFeedback && (
                <p className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-amber-800">
                  <span className="font-semibold">Client feedback:</span> {sub.clientFeedback}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  Submitted{' '}
                  {new Date(sub.submittedAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
                {sub.status === 'REVISION_REQUESTED' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onResubmit(sub._id, { description: sub.description })}
                    className="rounded-md bg-amber-600 px-2.5 py-1 font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    Resubmit Revision
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
