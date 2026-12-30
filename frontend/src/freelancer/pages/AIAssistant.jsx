import { useEffect, useState } from 'react';
import PageHeader from '../components/common/PageHeader.jsx';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import AiChatTab from '../components/ai/AiChatTab.jsx';
import AiBriefAnalysisTab from '../components/ai/AiBriefAnalysisTab.jsx';
import AiPlanningTab from '../components/ai/AiPlanningTab.jsx';
import AiProposalTab from '../components/ai/AiProposalTab.jsx';
import AiWorkspaceToolsTab from '../components/ai/AiWorkspaceToolsTab.jsx';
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
} from '../services/aiService.js';
import { fetchProjects } from '../services/projectService.js';
import { fetchFreelancerWorkspaces } from '../services/workspaceService.js';
import { createTask } from '../services/taskService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const TABS = [
  { id: 'chat', label: 'AI Chat' },
  { id: 'brief', label: 'Brief Analysis' },
  { id: 'planning', label: 'Effort & Tasks' },
  { id: 'proposal', label: 'Proposal Helper' },
  { id: 'workspace', label: 'Risk, Scope & Report' },
];

export default function AIAssistant() {
  const { getAccessToken } = useFreelancerAuth();

  const [activeTab, setActiveTab] = useState('chat');
  const [aiStatus, setAiStatus] = useState({ configured: true, model: 'openai/gpt-oss-120b' });
  const [projects, setProjects] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('');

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
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const token = getAccessToken?.() || undefined;

    Promise.all([
      fetchAiStatus({ token, signal: controller.signal }),
      fetchProjects({ limit: 50 }, { token, signal: controller.signal }),
      fetchFreelancerWorkspaces('current', { token, signal: controller.signal }),
    ])
      .then(([statusRes, projRes, wsRes]) => {
        setAiStatus(statusRes?.data || { configured: false, model: 'openai/gpt-oss-120b' });
        const projList = projRes?.data?.projects || [];
        const wsList = wsRes?.data?.workspaces || [];
        setProjects(projList);
        setWorkspaces(wsList);
        if (projList[0]?._id) setSelectedProjectId(projList[0]._id);
        if (wsList[0]?._id) setSelectedWorkspaceId(wsList[0]._id);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load AI assistant context.' });
        }
      });

    return () => controller.abort();
  }, [getAccessToken]);

  const notConfigured = !aiStatus.configured;

  const handleChatSend = async (text) => {
    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setIsChatLoading(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      const res = await sendAiChat(
        {
          message: text,
          projectId: selectedWorkspaceId ? undefined : selectedProjectId || undefined,
          workspaceId: selectedWorkspaceId || undefined,
          history: messages,
        },
        { token }
      );
      setMessages([
        ...nextHistory,
        { role: 'assistant', content: res?.data?.reply || '', model: res?.data?.model },
      ]);
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'AI chat failed.' });
    } finally {
      setIsChatLoading(false);
    }
  };

  const runAction = async (fn, onSuccess) => {
    setIsBusy(true);
    setToast(null);
    try {
      const res = await fn();
      onSuccess(res);
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'AI request failed.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmAddTasks = async (tasksToSave) => {
    if (!selectedWorkspaceId) return false;
    return runAction(
      async () => {
        const token = getAccessToken?.() || undefined;
        for (const t of tasksToSave) {
          await createTask(
            {
              workspaceId: selectedWorkspaceId,
              title: t.title,
              description: t.description,
              priority: t.priority,
              status: 'TODO',
            },
            { token }
          );
        }
      },
      () => {
        setSuggestedTasks([]);
        setToast({
          type: 'success',
          message: `Added ${tasksToSave.length} confirmed task(s) to your project workspace.`,
        });
      }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        description="Groq-powered AI assistant for brief analysis, planning, proposals, and risk monitoring."
      />

      {notConfigured && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p className="font-semibold">Groq API is not configured yet</p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            Add <code>GROQ_API_KEY</code> and <code>GROQ_MODEL=openai/gpt-oss-120b</code> to{' '}
            <code>backend/.env</code> and restart the backend server to enable live AI responses. No fake AI responses are returned.
          </p>
        </div>
      )}

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      {/* Refreshing 2-Column Studio Layout: Left context + mode rail, Right focused AI canvas */}
      <div className="grid gap-5 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              AI Modes
            </p>
            <div className="space-y-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                    activeTab === tab.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Context
            </p>
            <div>
              <label htmlFor="aiProjectSelect" className="block text-[11px] font-medium text-slate-600">
                Project (Brief & Proposal)
              </label>
              <select
                id="aiProjectSelect"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="">None selected</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="aiWorkspaceSelect" className="block text-[11px] font-medium text-slate-600">
                Active Workspace
              </label>
              <select
                id="aiWorkspaceSelect"
                value={selectedWorkspaceId}
                onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="">None selected</option>
                {workspaces.map((ws) => (
                  <option key={ws._id} value={ws._id}>
                    {ws.projectId?.title || 'Workspace'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-9">

      {activeTab === 'chat' && (
        <AiChatTab
          messages={messages}
          isLoading={isChatLoading}
          disabled={notConfigured}
          hasContext={Boolean(selectedProjectId || selectedWorkspaceId)}
          onSend={handleChatSend}
          onClear={() => setMessages([])}
        />
      )}

      {activeTab === 'brief' && (
        <AiBriefAnalysisTab
          selectedProjectId={selectedProjectId}
          analysis={analysis}
          clarifications={clarifications}
          isBusy={isBusy}
          disabled={notConfigured}
          onAnalyze={() =>
            runAction(
              () => analyzeProjectBrief(selectedProjectId, { token: getAccessToken?.() || undefined }),
              (res) => setAnalysis(res?.data?.analysis || null)
            )
          }
          onClarify={() =>
            runAction(
              () => fetchClarifications(selectedProjectId, { token: getAccessToken?.() || undefined }),
              (res) => setClarifications(res?.data?.clarifications || null)
            )
          }
        />
      )}

      {activeTab === 'planning' && (
        <AiPlanningTab
          selectedProjectId={selectedProjectId}
          selectedWorkspaceId={selectedWorkspaceId}
          estimate={estimate}
          suggestedTasks={suggestedTasks}
          isBusy={isBusy}
          disabled={notConfigured}
          onEstimate={() =>
            runAction(
              () =>
                estimateProjectEffort(
                  {
                    projectId: selectedProjectId || undefined,
                    workspaceId: selectedWorkspaceId || undefined,
                  },
                  { token: getAccessToken?.() || undefined }
                ),
              (res) => setEstimate(res?.data?.estimate || null)
            )
          }
          onGenerateTasks={() =>
            runAction(
              () => generateAiTasks(selectedWorkspaceId, { token: getAccessToken?.() || undefined }),
              (res) => setSuggestedTasks(res?.data?.suggestedTasks || [])
            )
          }
          onConfirmAddTasks={handleConfirmAddTasks}
        />
      )}

      {activeTab === 'proposal' && (
        <AiProposalTab
          selectedProjectId={selectedProjectId}
          result={proposalResult}
          isBusy={isBusy}
          disabled={notConfigured}
          onGenerate={(payload) =>
            runAction(
              () => assistProposalWithAi(payload, { token: getAccessToken?.() || undefined }),
              (res) => setProposalResult(res?.data || null)
            )
          }
        />
      )}

      {activeTab === 'workspace' && (
        <AiWorkspaceToolsTab
          selectedWorkspaceId={selectedWorkspaceId}
          riskData={riskData}
          scopeData={scopeData}
          reportData={reportData}
          isBusy={isBusy}
          disabled={notConfigured}
          onCheckRisk={() =>
            runAction(
              () => analyzeDeadlineRisk(selectedWorkspaceId, { token: getAccessToken?.() || undefined }),
              (res) => setRiskData(res?.data || null)
            )
          }
          onCheckScope={(clientRequest) =>
            runAction(
              () => checkScopeChange(selectedWorkspaceId, clientRequest, { token: getAccessToken?.() || undefined }),
              (res) => setScopeData(res?.data?.result || null)
            )
          }
          onGenerateReport={() =>
            runAction(
              () => generateProgressReport(selectedWorkspaceId, { token: getAccessToken?.() || undefined }),
              (res) => setReportData(res?.data || null)
            )
          }
        />
      )}
        </div>
      </div>
    </div>
  );
}
