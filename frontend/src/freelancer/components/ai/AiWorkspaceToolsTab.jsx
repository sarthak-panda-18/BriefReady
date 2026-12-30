import { useState } from 'react';
import { ResultListCard } from './AiBriefAnalysisTab.jsx';

export default function AiWorkspaceToolsTab({
  selectedWorkspaceId,
  riskData,
  scopeData,
  reportData,
  isBusy,
  disabled,
  onCheckRisk,
  onCheckScope,
  onGenerateReport,
}) {
  const [clientRequest, setClientRequest] = useState('');

  return (
    <div className="space-y-6">
      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          disabled={!selectedWorkspaceId || isBusy || disabled}
          onClick={onCheckRisk}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Analyze Deadline Risk
        </button>
        <button
          type="button"
          disabled={!selectedWorkspaceId || isBusy || disabled}
          onClick={onGenerateReport}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Generate Progress Report
        </button>
        {!selectedWorkspaceId && (
          <span className="text-xs text-slate-500">
            Select an active project workspace above to run these tools.
          </span>
        )}
      </div>

      {/* Scope check form */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Scope Change Monitor</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Compare a new client request against the locked approved agreement. AI never modifies agreements.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={clientRequest}
            onChange={(e) => setClientRequest(e.target.value)}
            placeholder="Paste a new client request (e.g. Add multi-language PDF invoicing)"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={!selectedWorkspaceId || !clientRequest.trim() || isBusy || disabled}
            onClick={() => onCheckScope(clientRequest.trim())}
            className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
          >
            Check Scope
          </button>
        </div>

        {scopeData && (
          <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
            <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
              {scopeData.classification}
            </span>
            <p className="text-sm text-slate-800">{scopeData.explanation}</p>
            <ResultListCard title="Scope Differences" items={scopeData.scopeDifferences} tone="amber" />
            <p className="text-slate-600">
              <span className="font-semibold">Recommended next step:</span> {scopeData.recommendedNextStep}
            </p>
          </div>
        )}
      </section>

      {/* Deadline risk output */}
      {riskData && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">Deadline Risk Analysis</h3>
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
              Risk: {riskData.assessment?.overallRisk}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Factual DB metrics: {riskData.facts?.progress?.completedTasks}/
            {riskData.facts?.progress?.totalTasks} tasks completed (
            {riskData.facts?.progress?.percentage}%), {riskData.facts?.overdueTaskCount} overdue.
          </p>
          <p className="text-sm text-slate-800">{riskData.assessment?.summary}</p>
          <div className="grid gap-3 md:grid-cols-2">
            <ResultListCard title="Tasks at Risk" items={riskData.assessment?.riskTasks} tone="rose" />
            <ResultListCard title="Reasons" items={riskData.assessment?.reasons} tone="amber" />
            <ResultListCard title="Corrective Actions" items={riskData.assessment?.correctiveActions} tone="indigo" />
            <ResultListCard title="Recommended Priorities" items={riskData.assessment?.recommendedPriorities} />
          </div>
        </section>
      )}

      {/* Progress report output */}
      {reportData && (
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">AI Progress Report</h3>
          <p className="text-xs text-slate-500">
            Facts: {reportData.facts?.progress?.completedTasks}/
            {reportData.facts?.progress?.totalTasks} completed · Milestones:{' '}
            {reportData.facts?.milestoneStats?.completed}/
            {reportData.facts?.milestoneStats?.total} · Overdue: {reportData.facts?.overdueTaskCount}
          </p>
          <div className="space-y-2.5 text-sm text-slate-700">
            <p><span className="font-semibold text-slate-900">Overview:</span> {reportData.report?.overview}</p>
            <p><span className="font-semibold text-slate-900">Tasks:</span> {reportData.report?.taskSummary}</p>
            <p><span className="font-semibold text-slate-900">Milestones:</span> {reportData.report?.milestoneSummary}</p>
            <p><span className="font-semibold text-slate-900">Submissions:</span> {reportData.report?.submissionStatus}</p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <ResultListCard title="Current Challenges" items={reportData.report?.currentChallenges} tone="amber" />
            <ResultListCard title="Suggested Next Actions" items={reportData.report?.suggestedNextActions} tone="indigo" />
          </div>
        </section>
      )}
    </div>
  );
}
