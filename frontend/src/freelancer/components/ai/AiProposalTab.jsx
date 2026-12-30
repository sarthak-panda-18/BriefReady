import { useState } from 'react';
import { ResultListCard } from './AiBriefAnalysisTab.jsx';

export default function AiProposalTab({
  selectedProjectId,
  result,
  isBusy,
  disabled,
  onGenerate,
}) {
  const [mode, setMode] = useState('generate');
  const [approach, setApproach] = useState('');
  const [budget, setBudget] = useState('');
  const [duration, setDuration] = useState('');
  const [existingProposal, setExistingProposal] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onGenerate({
      mode,
      projectId: selectedProjectId || undefined,
      approach,
      budget,
      duration,
      existingProposal,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {['generate', 'improve'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                mode === m
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {m === 'generate' ? 'Generate Proposal Draft' : 'Improve Existing Proposal'}
            </button>
          ))}
        </div>

        {mode === 'generate' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Proposed budget (e.g. $1,200)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Estimated duration (e.g. 2–3 weeks)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
              placeholder="Brief notes on your proposed implementation approach..."
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
            />
          </div>
        ) : (
          <textarea
            rows={5}
            value={existingProposal}
            onChange={(e) => setExistingProposal(e.target.value)}
            placeholder="Paste your existing proposal draft here for improvement suggestions..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        )}

        <button
          type="submit"
          disabled={isBusy || disabled}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isBusy ? 'Generating...' : mode === 'generate' ? 'Generate Draft' : 'Get Improvement Suggestions'}
        </button>
        <p className="text-[11px] text-slate-500">
          AI never auto-submits proposals. Review and edit before submitting manually.
        </p>
      </form>

      {result?.result && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            {result.mode === 'improve' ? 'Proposal Review & Revision' : 'Generated Proposal Draft'}
          </h3>

          {result.mode === 'improve' && (
            <div className="grid gap-3 md:grid-cols-2">
              <ResultListCard title="Strengths" items={result.result.strengths} tone="indigo" />
              <ResultListCard title="Suggested Improvements" items={result.result.improvements} tone="amber" />
            </div>
          )}

          {Object.entries(result.result.revisedDraft || result.result)
            .filter(([, val]) => typeof val === 'string')
            .map(([key, val]) => (
              <div key={key} className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {key.replace(/([A-Z])/g, ' $1')}
                </p>
                <p className="mt-1 whitespace-pre-line text-slate-700">{val}</p>
              </div>
            ))}
        </section>
      )}
    </div>
  );
}
