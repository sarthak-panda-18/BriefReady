import { useEffect, useState } from 'react';
import AiChatTab from '../ai/AiChatTab.jsx';
import AiBriefAnalysisTab from '../ai/AiBriefAnalysisTab.jsx';
import AiPlanningTab from '../ai/AiPlanningTab.jsx';
import AiProposalTab from '../ai/AiProposalTab.jsx';
import AiWorkspaceToolsTab from '../ai/AiWorkspaceToolsTab.jsx';
import {
  fetchAiStatus,
  analyzeProjectBrief,
  fetchClarifications,
  estimateProjectEffort,
  generateAiTasks,
  assistProposalWithAi,
  analyzeDeadlineRisk,
  checkScopeChange,
  generateProgressReport,
  sendAiChat,
} from '../../services/aiService.js';
import { createTask } from '../../services/taskService.js';

const AI_SUBTABS = [
  { id: 'chat', label: 'AI Chat' },
  { id: 'brief', label: 'Brief Analysis' },
  { id: 'planning', label: 'Effort & Tasks' },
  { id: 'proposal', label: 'Proposal Helper' },
  { id: 'workspace', label: 'Risk, Scope & Report' },
];

export default function ProjectWorkspaceAiTab({
  workspaceId,
  projectId,
  projectTitle,
  token,
  onTasksAdded,
  onNotify,
}) {
  const [activeSubTab, setActiveSubTab] = useState('chat');
  const [aiStatus, setAiStatus] = useState({ configured: true, model: 'openai/gpt-oss-120b' });
  const [messages, setMessages] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [clarifications, setClarifications] = useState(null);
  const [estimate, setEstimate] = useState(null);
  const [suggestedTasks, setSuggestedTasks] = useState([]);
  const [proposalResult, setProposalResult] = useState(null);
  const [riskData, setRiskData] = useState(null);
  const [scopeData, setScopeData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchAiStatus({ token, signal: controller.signal })
      .then((res) => setAiStatus(res?.data || { configured: false, model: 'openai/gpt-oss-120b' }))
      .catch(() => {});
    return () => controller.abort();
  }, [token]);

  const notConfigured = !aiStatus.configured;

  const runAction = async (fn, onSuccess) => {
    setIsBusy(true);
    try {
      const res = await fn();
      onSuccess(res);
      return true;
    } catch (err) {
      onNotify?.({ type: 'error', message: err.message || 'AI request failed.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleChatSend = async (text) => {
    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setIsChatLoading(true);
    try {
      const res = await sendAiChat(
        {
          message: text,
          workspaceId,
          history: messages,
        },
        { token }
      );
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: res?.data?.reply || '', model: res?.data?.model },
      ]);
    } catch (err) {
      onNotify?.({ type: 'error', message: err.message || 'AI chat failed.' });
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleConfirmAddTasks = async (tasksToSave) => {
    return runAction(
      async () => {
        for (const t of tasksToSave) {
          await createTask(
            {
              workspaceId,
              title: t.title,
              description: t.description,
              priority: t.priority,
              status: 'TODO',
            },
            { token }
          );
        }
      },
      async () => {
        setSuggestedTasks([]);
        onNotify?.({
          type: 'success',
          message: `Added ${tasksToSave.length} task(s) directly to this project.`,
        });
        await onTasksAdded?.();
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            AI Assistant · {projectTitle || 'Current Project'}
          </p>
          <p className="text-xs text-slate-500">
            Locked to this project workspace — all answers, risks, and generated tasks stay inside this project.
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          {AI_SUBTABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeSubTab === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {notConfigured && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
        >
          <p className="font-semibold">Groq API is not configured</p>
          <p className="mt-1 text-amber-800">
            Add <code>GROQ_API_KEY</code> and <code>GROQ_MODEL=openai/gpt-oss-120b</code> in{' '}
            <code>backend/.env</code> and restart the backend server to enable live responses.
          </p>
        </div>
      )}

      {activeSubTab === 'chat' && (
        <AiChatTab
          messages={messages}
          isLoading={isChatLoading}
          disabled={notConfigured}
          hasContext
          onSend={handleChatSend}
          onClear={() => setMessages([])}
        />
      )}

      {activeSubTab === 'brief' && (
        <AiBriefAnalysisTab
          selectedProjectId={projectId}
          analysis={analysis}
          clarifications={clarifications}
          isBusy={isBusy}
          disabled={notConfigured}
          onAnalyze={() =>
            runAction(
              () => analyzeProjectBrief(projectId, { token }),
              (res) => setAnalysis(res?.data?.analysis || null)
            )
          }
          onClarify={() =>
            runAction(
              () => fetchClarifications(projectId, { token }),
              (res) => setClarifications(res?.data?.clarifications || null)
            )
          }
        />
      )}

      {activeSubTab === 'planning' && (
        <AiPlanningTab
          selectedProjectId={projectId}
          selectedWorkspaceId={workspaceId}
          estimate={estimate}
          suggestedTasks={suggestedTasks}
          isBusy={isBusy}
          disabled={notConfigured}
          onEstimate={() =>
            runAction(
              () => estimateProjectEffort({ projectId, workspaceId }, { token }),
              (res) => setEstimate(res?.data?.estimate || null)
            )
          }
          onGenerateTasks={() =>
            runAction(
              () => generateAiTasks(workspaceId, { token }),
              (res) => setSuggestedTasks(res?.data?.suggestedTasks || [])
            )
          }
          onConfirmAddTasks={handleConfirmAddTasks}
        />
      )}

      {activeSubTab === 'proposal' && (
        <AiProposalTab
          selectedProjectId={projectId}
          result={proposalResult}
          isBusy={isBusy}
          disabled={notConfigured}
          onGenerate={(payload) =>
            runAction(
              () => assistProposalWithAi(payload, { token }),
              (res) => setProposalResult(res?.data || null)
            )
          }
        />
      )}

      {activeSubTab === 'workspace' && (
        <AiWorkspaceToolsTab
          selectedWorkspaceId={workspaceId}
          riskData={riskData}
          scopeData={scopeData}
          reportData={reportData}
          isBusy={isBusy}
          disabled={notConfigured}
          onCheckRisk={() =>
            runAction(
              () => analyzeDeadlineRisk(workspaceId, { token }),
              (res) => setRiskData(res?.data || null)
            )
          }
          onCheckScope={(clientRequest) =>
            runAction(
              () => checkScopeChange(workspaceId, clientRequest, { token }),
              (res) => setScopeData(res?.data?.result || null)
            )
          }
          onGenerateReport={() =>
            runAction(
              () => generateProgressReport(workspaceId, { token }),
              (res) => setReportData(res?.data || null)
            )
          }
        />
      )}
    </div>
  );
}
