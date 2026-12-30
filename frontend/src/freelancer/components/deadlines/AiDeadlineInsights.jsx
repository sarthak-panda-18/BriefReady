import { useState } from 'react';
import { analyzeDeadlineRisk } from '../../services/aiService.js';
import { ResultListCard } from '../ai/AiBriefAnalysisTab.jsx';

export default function AiDeadlineInsights({ workspaceId }) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await analyzeDeadlineRisk(workspaceId);
      setData(res?.data || null);
    } catch (err) {
      setError(err.message || 'Could not generate AI deadline insights.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            AI Deadline Insights
          </h3>
          <p className="text-xs text-slate-500">
            Uses real task, milestone, submission, and extension history. AI never changes deadlines.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={handleAnalyze}
          className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-600 disabled:opacity-50"
        >
          {isLoading ? 'Analyzing...' : 'Run AI Assessment'}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}

      {data && (
        <div className="mt-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
              Delivery Risk: {data.assessment?.overallRisk}
            </span>
          </div>

          <p className="text-sm text-slate-700">{data.assessment?.summary}</p>

          <div className="grid gap-3 md:grid-cols-2">
            <ResultListCard title="Tasks Requiring Attention" items={data.assessment?.riskTasks} tone="rose" />
            <ResultListCard title="Suggested Corrective Actions" items={data.assessment?.correctiveActions} tone="indigo" />
          </div>
        </div>
      )}
    </section>
  );
}
