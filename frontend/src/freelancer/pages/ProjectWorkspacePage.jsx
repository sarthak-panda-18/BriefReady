import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ProfileToast from '../components/profile/ProfileToast.jsx';
import ProjectHeader from '../components/project/ProjectHeader.jsx';
import ProjectTabs, { WORKSPACE_TABS } from '../components/project/ProjectTabs.jsx';
import ProjectOverviewTab from '../components/project/ProjectOverviewTab.jsx';
import ProjectActivity from '../components/project/ProjectActivity.jsx';
import ProjectWorkspaceAiTab from '../components/project/ProjectWorkspaceAiTab.jsx';
import ProjectWorkspaceReviewsTab from '../components/project/ProjectWorkspaceReviewsTab.jsx';
import KanbanBoard from '../components/workspace/KanbanBoard.jsx';
import TaskForm from '../components/workspace/TaskForm.jsx';
import TaskDetails from '../components/workspace/TaskDetails.jsx';
import MilestoneTracker from '../components/workspace/MilestoneTracker.jsx';
import FileAttachments from '../components/workspace/FileAttachments.jsx';
import WorkSubmission from '../components/workspace/WorkSubmission.jsx';
import DeadlineOverview from '../components/deadlines/DeadlineOverview.jsx';
import DeadlineAlerts from '../components/deadlines/DeadlineAlerts.jsx';
import ExtensionHistory from '../components/deadlines/ExtensionHistory.jsx';
import ExtensionRequestForm from '../components/deadlines/ExtensionRequestForm.jsx';
import AiDeadlineInsights from '../components/deadlines/AiDeadlineInsights.jsx';
import NegotiationChat from '../components/negotiations/NegotiationChat.jsx';
import BudgetNegotiation from '../components/negotiations/BudgetNegotiation.jsx';
import DeadlineNegotiation from '../components/negotiations/DeadlineNegotiation.jsx';
import AgreementSummary from '../components/negotiations/AgreementSummary.jsx';
import NegotiationTimeline from '../components/negotiations/NegotiationTimeline.jsx';
import {
  fetchWorkspaceById,
  createMilestone,
  updateMilestoneStatus,
  uploadWorkspaceFile,
  uploadTaskFile,
} from '../services/workspaceService.js';
import {
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../services/taskService.js';
import { createSubmission, resubmitWork } from '../services/submissionService.js';
import {
  submitDeadlineExtension,
  withdrawDeadlineExtension,
} from '../services/deadlineService.js';
import {
  sendNegotiationMessage,
  submitNegotiationOffer,
  respondToNegotiationOffer,
} from '../services/negotiationService.js';
import { approveAgreement, createOrReviseAgreement } from '../services/agreementService.js';
import { useFreelancerAuth } from '../context/FreelancerAuthContext.jsx';

const VALID_TAB_IDS = new Set(WORKSPACE_TABS.map((t) => t.id));

export default function ProjectWorkspacePage() {
  const { workspaceId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { getAccessToken } = useFreelancerAuth();

  const tabParam = searchParams.get('tab');
  const activeTab = VALID_TAB_IDS.has(tabParam) ? tabParam : 'overview';

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const [toast, setToast] = useState(null);

  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [extensionModalOpen, setExtensionModalOpen] = useState(false);

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId }, { replace: true });
  };

  const loadWorkspace = useCallback(
    async (signal) => {
      const token = getAccessToken?.() || undefined;
      try {
        const res = await fetchWorkspaceById(workspaceId, { token, signal });
        setData(res?.data || null);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setToast({ type: 'error', message: err.message || 'Failed to load workspace.' });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [workspaceId, getAccessToken]
  );

  // Reset stale state immediately whenever switching projects so data never bleeds between projects
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setSelectedTask(null);
    setEditingTask(null);
    setTaskFormOpen(false);
    setExtensionModalOpen(false);
    setIsLoading(true);
    loadWorkspace(controller.signal);
    return () => controller.abort();
  }, [workspaceId, loadWorkspace]);

  const handleSaveTask = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      if (editingTask) {
        await updateTask(editingTask._id, payload, { token });
        setToast({ type: 'success', message: 'Task updated.' });
      } else {
        await createTask({ workspaceId, ...payload }, { token });
        setToast({ type: 'success', message: 'Task created.' });
      }
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to save task.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleMoveStatus = async (taskId, status) => {
    setIsBusy(true);
    try {
      const token = getAccessToken?.() || undefined;
      await updateTaskStatus(taskId, status, { token });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to move task.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setIsBusy(true);
    try {
      const token = getAccessToken?.() || undefined;
      await deleteTask(taskId, { token });
      setToast({ type: 'success', message: 'Task deleted.' });
      if (selectedTask?._id === taskId) setSelectedTask(null);
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to delete task.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateMilestone = async (payload) => {
    setIsBusy(true);
    try {
      const token = getAccessToken?.() || undefined;
      await createMilestone({ workspaceId, ...payload }, { token });
      setToast({ type: 'success', message: 'Milestone added.' });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to add milestone.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateMilestoneStatus = async (milestoneId, status) => {
    setIsBusy(true);
    try {
      const token = getAccessToken?.() || undefined;
      await updateMilestoneStatus(milestoneId, status, { token });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to update milestone.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleUploadWorkspaceFile = async (file) => {
    setIsUploading(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await uploadWorkspaceFile(workspaceId, file, { token });
      setToast({ type: 'success', message: `Uploaded "${file.name}".` });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'File upload failed.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadTaskFile = async (taskId, file) => {
    setIsUploading(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await uploadTaskFile(taskId, file, { token });
      setToast({ type: 'success', message: `Attached "${file.name}".` });
      const res = await fetchWorkspaceById(workspaceId, { token });
      setData(res?.data || null);
      const updated = (res?.data?.tasks || []).find((t) => t._id === taskId);
      if (updated) setSelectedTask(updated);
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Task attachment failed.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitWork = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await createSubmission({ workspaceId, ...payload }, { token });
      setToast({ type: 'success', message: 'Work submitted for client review.' });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit work.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleResubmitWork = async (submissionId, payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await resubmitWork(submissionId, payload, { token });
      setToast({ type: 'success', message: 'Revision resubmitted for client review.' });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to resubmit work.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmitExtension = async (payload) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await submitDeadlineExtension({ workspaceId, ...payload }, { token });
      setToast({
        type: 'success',
        message: 'Deadline extension request submitted and awaiting client approval.',
      });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit extension request.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleWithdrawExtension = async (id) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await withdrawDeadlineExtension(id, { token });
      setToast({ type: 'success', message: 'Extension request withdrawn.' });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to withdraw extension request.' });
    } finally {
      setIsBusy(false);
    }
  };

  // Negotiation handlers scoped strictly to this project's linked negotiation
  const negId = data?.negotiationData?.negotiation?._id;
  const negClosed = ['AGREED', 'CLOSED', 'CANCELLED'].includes(
    data?.negotiationData?.negotiation?.status
  );
  const msgClosed = ['CLOSED', 'CANCELLED'].includes(
    data?.negotiationData?.negotiation?.status
  );

  const handleSendNegMessage = async (text) => {
    if (!negId) return false;
    setIsSendingMsg(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await sendNegotiationMessage(negId, text, { token });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to send message.' });
      return false;
    } finally {
      setIsSendingMsg(false);
    }
  };

  const handleSubmitOffer = async (payload) => {
    if (!negId) return false;
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await submitNegotiationOffer(negId, payload, { token });
      setToast({ type: 'success', message: 'Offer submitted.' });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to submit offer.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleRespondOffer = async (offerId, action) => {
    if (!negId) return;
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await respondToNegotiationOffer(negId, offerId, action, { token });
      setToast({ type: 'success', message: `Offer ${action === 'ACCEPT' ? 'accepted' : 'rejected'}.` });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to respond to offer.' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateOrReviseAgreement = async (payload) => {
    if (!negId) return false;
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await createOrReviseAgreement(negId, payload, { token });
      setToast({ type: 'success', message: 'Agreement revision saved.' });
      await loadWorkspace();
      return true;
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to save agreement.' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const handleApproveAgreement = async (agreementId) => {
    setIsBusy(true);
    setToast(null);
    try {
      const token = getAccessToken?.() || undefined;
      await approveAgreement(agreementId, { token });
      setToast({ type: 'success', message: 'Approval recorded.' });
      await loadWorkspace();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to approve agreement.' });
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-12 animate-pulse rounded-xl border border-slate-200 bg-white" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const workspace = data?.workspace;
  if (!workspace) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-slate-900">Project workspace not found</p>
        <Link
          to="/freelancer/my-projects"
          className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Back to My Projects
        </Link>
      </section>
    );
  }

  const tabCounts = {
    tasks: data?.tasks?.length || 0,
    deadlines: data?.extensionRequests?.length || 0,
    milestones: data?.milestones?.length || 0,
    deliverables: data?.submissions?.length || 0,
    reviews: data?.reviews?.length || 0,
    activity: data?.activity?.length || 0,
  };

  return (
    <div className="space-y-5">
      <ProjectHeader
        workspace={workspace}
        progress={data?.progress}
        deadlineInfo={data?.deadlineInfo}
      />

      <ProfileToast toast={toast} onDismiss={() => setToast(null)} />

      <ProjectTabs
        activeTab={activeTab}
        onChange={handleSelectTab}
        counts={tabCounts}
      />

      {activeTab === 'overview' && (
        <ProjectOverviewTab
          workspace={workspace}
          progress={data?.progress}
          milestoneStats={data?.milestoneStats}
          deadlineInfo={data?.deadlineInfo}
          alerts={data?.alerts || []}
          negotiationData={data?.negotiationData}
          activity={data?.activity || []}
          onNavigateTab={handleSelectTab}
        />
      )}

      {activeTab === 'tasks' && (
        <KanbanBoard
          tasks={data?.tasks || []}
          isBusy={isBusy}
          onCreateClick={() => {
            setEditingTask(null);
            setTaskFormOpen(true);
          }}
          onMoveStatus={handleMoveStatus}
          onSelectTask={setSelectedTask}
          onEditTask={(task) => {
            setEditingTask(task);
            setTaskFormOpen(true);
          }}
          onDeleteTask={handleDeleteTask}
        />
      )}

      {activeTab === 'ai' && (
        <ProjectWorkspaceAiTab
          workspaceId={workspaceId}
          projectId={String(workspace.projectId?._id || workspace.projectId || '')}
          projectTitle={workspace.projectId?.title || 'Project'}
          token={getAccessToken?.() || undefined}
          onTasksAdded={loadWorkspace}
          onNotify={setToast}
        />
      )}

      {activeTab === 'negotiations' && (
        data?.negotiationData?.negotiation ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <NegotiationChat
                messages={data.negotiationData.messages || []}
                disabled={msgClosed}
                isSending={isSendingMsg}
                onSend={handleSendNegMessage}
              />
              <BudgetNegotiation
                offers={data.negotiationData.offers || []}
                initialBudget={data.negotiationData.negotiation.proposalId?.proposedBudget}
                agreedBudget={data.negotiationData.negotiation.agreedBudget}
                disabled={negClosed}
                isBusy={isBusy}
                onSubmitOffer={handleSubmitOffer}
                onRespondOffer={handleRespondOffer}
              />
              <DeadlineNegotiation
                offers={data.negotiationData.offers || []}
                agreedDeadline={data.negotiationData.negotiation.agreedDeadline}
                disabled={negClosed}
                isBusy={isBusy}
                onSubmitOffer={handleSubmitOffer}
                onRespondOffer={handleRespondOffer}
              />
            </div>

            <div className="space-y-6 lg:col-span-5">
              <AgreementSummary
                negotiation={data.negotiationData.negotiation}
                agreement={data.negotiationData.activeAgreement || workspace.agreementId}
                isBusy={isBusy}
                onCreateOrRevise={handleCreateOrReviseAgreement}
                onApprove={handleApproveAgreement}
              />
              <NegotiationTimeline events={data.negotiationData.events || []} />
            </div>
          </div>
        ) : (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-800">No linked negotiation thread found</p>
            <p className="mt-1 text-xs text-slate-500">
              This project has an approved agreement recorded below.
            </p>
            <div className="mx-auto mt-4 max-w-lg text-left">
              <AgreementSummary
                negotiation={{ status: 'AGREED', projectId: workspace.projectId }}
                agreement={workspace.agreementId}
                isBusy={false}
                onCreateOrRevise={() => {}}
                onApprove={() => {}}
              />
            </div>
          </section>
        )
      )}

      {activeTab === 'deadlines' && (
        <div className="space-y-6">
          <DeadlineAlerts alerts={data?.alerts || []} />
          <DeadlineOverview
            deadlineInfo={data?.deadlineInfo}
            canRequestExtension={workspace.status !== 'COMPLETED' && workspace.status !== 'CANCELLED'}
            onRequestClick={() => setExtensionModalOpen(true)}
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <ExtensionHistory
              requests={data?.extensionRequests || []}
              isBusy={isBusy}
              onWithdraw={handleWithdrawExtension}
            />
            <AiDeadlineInsights workspaceId={workspaceId} />
          </div>
        </div>
      )}

      {activeTab === 'milestones' && (
        <MilestoneTracker
          milestones={data?.milestones || []}
          isBusy={isBusy}
          onCreate={handleCreateMilestone}
          onUpdateStatus={handleUpdateMilestoneStatus}
        />
      )}

      {activeTab === 'deliverables' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <WorkSubmission
              submissions={data?.submissions || []}
              workspaceFiles={data?.files || []}
              defaultDeliverables={workspace.agreementId?.agreedDeliverables || []}
              isBusy={isBusy}
              onSubmitWork={handleSubmitWork}
              onResubmit={handleResubmitWork}
            />
          </div>
          <div className="lg:col-span-5">
            <FileAttachments
              files={data?.files || []}
              isUploading={isUploading}
              onUpload={handleUploadWorkspaceFile}
            />
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <ProjectWorkspaceReviewsTab
          workspace={workspace}
          progress={data?.progress}
          reviews={data?.reviews || []}
          token={getAccessToken?.() || undefined}
          onReviewSubmitted={loadWorkspace}
          onNotify={setToast}
        />
      )}

      {activeTab === 'activity' && (
        <ProjectActivity activity={data?.activity || []} />
      )}

      {taskFormOpen && (
        <TaskForm
          task={editingTask}
          isBusy={isBusy}
          onClose={() => {
            setTaskFormOpen(false);
            setEditingTask(null);
          }}
          onSave={handleSaveTask}
        />
      )}

      {selectedTask && (
        <TaskDetails
          task={selectedTask}
          isUploading={isUploading}
          onClose={() => setSelectedTask(null)}
          onUploadFile={handleUploadTaskFile}
        />
      )}

      {extensionModalOpen && data?.deadlineInfo && (
        <ExtensionRequestForm
          projectTitle={workspace.projectId?.title || 'Project'}
          currentDeadline={data.deadlineInfo.currentDeadline}
          isBusy={isBusy}
          onClose={() => setExtensionModalOpen(false)}
          onSubmit={handleSubmitExtension}
        />
      )}
    </div>
  );
}
