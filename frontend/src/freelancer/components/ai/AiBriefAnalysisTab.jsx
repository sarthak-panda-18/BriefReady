export function ResultListCard({ title, items = [], tone = 'slate' }) {
  const toneClass =
    tone === 'amber'
      ? 'border-amber-200 bg-amber-50/50'
      : tone === 'rose'
        ? 'border-rose-200 bg-rose-50/50'
        : tone === 'indigo'
          ? 'border-indigo-200 bg-indigo-50/50'
          : 'border-slate-200 bg-slate-50';

  return (
    <div className={`rounded-lg border p-3.5 text-xs ${toneClass}`}>
      <p className="font-semibold uppercase tracking-wide text-slate-700">{title}</p>
      {items?.length > 0 ? (
        <ul className="mt-2 space-y-1 text-slate-700">
          {items.map((item, idx) => (
            <li key={idx}>• {item}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-1.5 text-slate-500">None identified.</p>
      )}
    </div>
  );
}

export default function AiBriefAnalysisTab({
  selectedProjectId,
  analysis,
  clarifications,
  isBusy,
  disabled,
  onAnalyze,
  onClarify,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          disabled={!selectedProjectId || isBusy || disabled}
          onClick={onAnalyze}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isBusy ? 'Analyzing...' : 'Analyze Project Brief'}
        </button>
        <button
          type="button"
          disabled={!selectedProjectId || isBusy || disabled}
          onClick={onClarify}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Generate Clarification Questions
        </button>
        {!selectedProjectId && (
          <span className="text-xs text-slate-500">Select a project above first.</span>
        )}
      </div>

      {analysis && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">AI Brief Analysis</h3>

          <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5 text-sm text-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
              Objective
            </p>
            <p className="mt-1">{analysis.objective}</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <ResultListCard title="Main Requirements" items={analysis.mainRequirements} />
            <ResultListCard title="Required Skills & Tech" items={analysis.requiredSkills} />
            <ResultListCard title="Expected Deliverables" items={analysis.expectedDeliverables} />
            <ResultListCard title="Constraints" items={analysis.importantConstraints} />
            <ResultListCard title="Missing Information" items={analysis.missingInformation} tone="amber" />
            <ResultListCard title="Potential Challenges" items={analysis.potentialChallenges} tone="rose" />
            <ResultListCard title="Dependencies & Assumptions" items={analysis.dependenciesAndAssumptions} tone="indigo" />
          </div>

          {analysis.aiNote && (
            <p className="text-xs italic text-slate-500">{analysis.aiNote}</p>
          )}
        </section>
      )}

      {clarifications && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">Requirement Clarifications</h3>

          <ResultListCard
            title="Vague or Incomplete Requirements"
            items={clarifications.vagueRequirements}
            tone="amber"
          />

          <div className="space-y-3">
            {(clarifications.questions || []).map((q, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <p className="text-sm font-semibold text-slate-900">{q.question}</p>
                <p className="mt-1 text-slate-600">
                  <span className="font-semibold">Why it matters:</span> {q.whyItMatters}
                </p>
                <p className="mt-0.5 text-slate-600">
                  <span className="font-semibold">Confirm before start:</span> {q.confirmBeforeStart}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
