import { useState } from 'react';
import { ResultListCard } from './AiBriefAnalysisTab.jsx';

export default function AiPlanningTab({
  selectedProjectId,
  selectedWorkspaceId,
  estimate,
  suggestedTasks,
  isBusy,
  disabled,
  onEstimate,
  onGenerateTasks,
  onConfirmAddTasks,
}) {
  const [selectedIndexes, setSelectedIndexes] = useState([]);

  const toggleIndex = (idx) => {
    setSelectedIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleSaveSelected = async () => {
    const tasksToSave = selectedIndexes.map((idx) => suggestedTasks[idx]).filter(Boolean);
    if (tasksToSave.length === 0) return;
    const ok = await onConfirmAddTasks(tasksToSave);
    if (ok) setSelectedIndexes([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <button
          type="button"
          disabled={(!selectedProjectId && !selectedWorkspaceId) || isBusy || disabled}
          onClick={onEstimate}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isBusy ? 'Working...' : 'Estimate Effort'}
        </button>
        <button
          type="button"
          disabled={!selectedWorkspaceId || isBusy || disabled}
          onClick={() => {
            setSelectedIndexes([]);
            onGenerateTasks();
          }}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          Generate Task Suggestions
        </button>
        {!selectedWorkspaceId && (
          <span className="text-xs text-slate-500">
            Select a workspace above to generate task suggestions from approved scope.
          </span>
        )}
      </div>

      {estimate && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">AI Effort Estimate</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                Complexity: {estimate.complexityLevel}
              </span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                {estimate.estimatedEffort}
              </span>
            </div>
          </div>

          {estimate.workComponents?.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2">Work Component</th>
                    <th className="px-4 py-2">Estimated Effort</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {estimate.workComponents.map((comp, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 font-medium text-slate-800">{comp.component}</td>
                      <td className="px-4 py-2 text-slate-600">{comp.estimatedHours}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <ResultListCard title="Potential Risks" items={estimate.risks} tone="rose" />
            <ResultListCard title="Assumptions" items={estimate.assumptions} tone="amber" />
          </div>

          <p className="text-xs italic text-slate-500">
            {estimate.disclaimer || 'AI suggestion only, not a guaranteed completion time.'}
          </p>
        </section>
      )}

      {suggestedTasks?.length > 0 && (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Suggested Tasks (Review Required)</h3>
              <p className="text-xs text-slate-500">
                Select tasks to add to your workspace Kanban board. Nothing is saved automatically.
              </p>
            </div>
            <button
              type="button"
              disabled={selectedIndexes.length === 0 || isBusy}
              onClick={handleSaveSelected}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Add {selectedIndexes.length} Selected Task{selectedIndexes.length === 1 ? '' : 's'}
            </button>
          </div>

          <div className="space-y-2.5">
            {suggestedTasks.map((task, idx) => {
              const checked = selectedIndexes.includes(idx);
              return (
                <label
                  key={idx}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-xs transition-colors ${
                    checked
                      ? 'border-indigo-300 bg-indigo-50/60'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleIndex(idx)}
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{task.title}</span>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {task.priority}
                      </span>
                      {task.suggestedDuration && (
                        <span className="text-[11px] text-slate-500">~{task.suggestedDuration}</span>
                      )}
                    </div>
                    {task.description && (
                      <p className="mt-1 text-slate-600">{task.description}</p>
                    )}
                    {task.dependencies?.length > 0 && (
                      <p className="mt-1 text-[11px] text-slate-500">
                        Dependencies: {task.dependencies.join(', ')}
                      </p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
