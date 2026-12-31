import { useState } from 'react';
import { AnimatedSelect } from '../../../components/ui/AnimatedSelect.jsx';
import Icon from '../common/Icons.jsx';

export default function MilestoneTracker({
  milestones,
  isBusy,
  onCreate,
  onUpdateStatus,
}) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !targetDate) {
      setError('Milestone title and target date are required.');
      return;
    }
    const ok = await onCreate({
      title: title.trim(),
      description: description.trim(),
      targetDate,
      deliverables: deliverablesText
        .split('\n')
        .map((d) => d.trim())
        .filter(Boolean),
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setTargetDate('');
      setDeliverablesText('');
      setShowForm(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Milestones</h3>
          <p className="text-xs text-slate-500">
            Explicitly tracked — never auto-completed by arbitrary tasks
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((p) => !p)}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          <Icon name="plus" className="h-3.5 w-3.5" />
          {showForm ? 'Close' : 'Add Milestone'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2.5 rounded-lg bg-slate-50 p-4 text-xs">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Milestone title *"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
            />
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2"
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
          />
          <textarea
            rows={2}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            placeholder="Associated deliverables (one per line)"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2"
          />
          {error && <p className="text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={isBusy}
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Save Milestone
          </button>
        </form>
      )}

      {milestones.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">No milestones added yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {milestones.map((ms) => (
            <li key={ms._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">{ms.title}</p>
                <p className="text-xs text-slate-500">
                  Target:{' '}
                  {new Date(ms.targetDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  {ms.description ? ` · ${ms.description}` : ''}
                </p>
              </div>
              <div className="w-36 shrink-0">
                <AnimatedSelect
                  value={ms.status}
                  disabled={isBusy}
                  onChange={(val) => onUpdateStatus(ms._id, val)}
                  options={[
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'IN_PROGRESS', label: 'In Progress' },
                    { value: 'COMPLETED', label: 'Completed' },
                  ]}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
