import mongoose from 'mongoose';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import Agreement from '../models/Agreement.js';
import Negotiation from '../models/Negotiation.js';
import NegotiationMessage from '../models/NegotiationMessage.js';
import NegotiationOffer from '../models/NegotiationOffer.js';
import NegotiationEvent from '../models/NegotiationEvent.js';
import DeadlineExtensionRequest from '../models/DeadlineExtensionRequest.js';
import Task from '../models/Task.js';
import Milestone from '../models/Milestone.js';
import FileAttachment from '../models/FileAttachment.js';
import WorkSubmission from '../models/WorkSubmission.js';
import Review from '../models/Review.js';
import Freelancer from '../models/Freelancer.js';
import {
  calculateMilestoneSummary,
  calculateTaskProgress,
} from '../utils/progressCalculator.js';
import {
  buildDeadlineAlerts,
  calculateDeadlineInfo,
} from '../utils/deadlineCalculator.js';
import { createNotification } from '../services/notificationService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

async function resolveFreelancer(freelancerId, req) {
  if (!freelancerId || freelancerId === 'current') {
    if (req?.user?.id && mongoose.isValidObjectId(req.user.id)) {
      const owned = await Freelancer.findOne({ userId: req.user.id });
      if (owned) return owned;
    }
    return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY });
  }
  if (!mongoose.isValidObjectId(freelancerId)) return null;
  return Freelancer.findById(freelancerId);
}

/**
 * Builds a chronological project activity timeline strictly from existing MongoDB records.
 * Avoids duplicating business data into a separate collection.
 */
function buildProjectActivity({
  workspace,
  tasks = [],
  milestones = [],
  submissions = [],
  negotiationEvents = [],
  extensionRequests = [],
}) {
  const items = [];

  items.push({
    id: `ws-start-${workspace._id}`,
    type: 'PROJECT_STARTED',
    title: 'Project workspace started',
    detail: `Launched from approved agreement revision #${workspace.agreementId?.revision || 1}.`,
    actor: 'SYSTEM',
    timestamp: workspace.startDate || workspace.createdAt,
  });

  for (const task of tasks) {
    items.push({
      id: `task-created-${task._id}`,
      type: 'TASK_CREATED',
      title: `Task created: ${task.title}`,
      detail: `Priority: ${task.priority} · Status: ${task.status}`,
      actor: 'FREELANCER',
      timestamp: task.createdAt,
    });
    if (task.completedAt) {
      items.push({
        id: `task-done-${task._id}`,
        type: 'TASK_COMPLETED',
        title: `Task completed: ${task.title}`,
        detail: 'Marked as COMPLETED.',
        actor: 'FREELANCER',
        timestamp: task.completedAt,
      });
    }
  }

  for (const ms of milestones) {
    items.push({
      id: `ms-created-${ms._id}`,
      type: 'MILESTONE_CREATED',
      title: `Milestone added: ${ms.title}`,
      detail: `Target date: ${new Date(ms.targetDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      actor: 'FREELANCER',
      timestamp: ms.createdAt,
    });
    if (ms.completedAt) {
      items.push({
        id: `ms-done-${ms._id}`,
        type: 'MILESTONE_COMPLETED',
        title: `Milestone completed: ${ms.title}`,
        detail: 'Explicitly marked completed.',
        actor: 'FREELANCER',
        timestamp: ms.completedAt,
      });
    }
  }

  for (const sub of submissions) {
    items.push({
      id: `sub-${sub._id}`,
      type: 'WORK_SUBMITTED',
      title: `Work submitted (Rev #${sub.revisionNumber})`,
      detail: `Status: ${sub.status}${sub.clientFeedback ? ` · Feedback: ${sub.clientFeedback}` : ''}`,
      actor: 'FREELANCER',
      timestamp: sub.submittedAt,
    });
  }

  for (const ev of negotiationEvents) {
    items.push({
      id: `neg-${ev._id}`,
      type: ev.eventType || 'NEGOTIATION_EVENT',
      title: ev.summary,
      detail: `Negotiation event`,
      actor: ev.actorRole || 'SYSTEM',
      timestamp: ev.createdAt,
    });
  }

  for (const ext of extensionRequests) {
    items.push({
      id: `ext-req-${ext._id}`,
      type: 'DEADLINE_EXTENSION_REQUESTED',
      title: 'Deadline extension requested',
      detail: `Requested ${new Date(ext.requestedDeadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} — ${ext.reason}`,
      actor: 'FREELANCER',
      timestamp: ext.requestedAt,
    });
    if (ext.decidedAt && ext.status !== 'PENDING') {
      items.push({
        id: `ext-dec-${ext._id}`,
        type: `DEADLINE_EXTENSION_${ext.status}`,
        title: `Deadline extension ${ext.status.toLowerCase()}`,
        detail: ext.rejectionReason ? `Reason: ${ext.rejectionReason}` : `Status updated to ${ext.status}.`,
        actor: ext.status === 'WITHDRAWN' ? 'FREELANCER' : 'CLIENT',
        timestamp: ext.decidedAt,
      });
    }
  }

  return items
    .filter((item) => item.timestamp)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * POST /api/workspaces
 * Creates a ProjectWorkspace strictly for an approved Agreement (status === 'AGREED').
 */
export async function createWorkspace(req, res) {
  try {
    const { agreementId } = req.body || {};
    if (!agreementId || !mongoose.isValidObjectId(agreementId)) {
      return sendError(res, 'A valid agreement ID is required', 400);
    }

    const agreement = await Agreement.findById(agreementId).populate('projectId');
    if (!agreement) {
      return sendError(res, 'Agreement not found', 404);
    }

    if (agreement.status !== 'AGREED') {
      return sendError(
        res,
        `Cannot create a workspace for an agreement with status "${agreement.status}". Both parties must approve first.`,
        400
      );
    }

    const existing = await ProjectWorkspace.findOne({ agreementId: agreement._id });
    if (existing) {
      return sendError(
        res,
        'A project workspace already exists for this approved agreement.',
        409
      );
    }

    const workspace = await ProjectWorkspace.create({
      projectId: agreement.projectId._id,
      agreementId: agreement._id,
      freelancerId: agreement.freelancerId,
      clientId: agreement.clientId,
      status: 'ACTIVE',
      startDate: new Date(),
      deadline: agreement.finalDeadline,
    });

    await createNotification({
      recipientId: agreement.freelancerId,
      recipientRole: 'FREELANCER',
      projectId: agreement.projectId._id,
      type: 'PROJECT_STARTED',
      title: 'Project Workspace Ready',
      message: `Workspace launched for "${agreement.projectId.title}".`,
      link: `/freelancer/my-projects/${workspace._id}`,
      dedupeKey: `workspace:${workspace._id}:PROJECT_STARTED`,
    });

    return sendSuccess(
      res,
      { workspace },
      'Project workspace created from approved agreement',
      201
    );
  } catch (err) {
    if (err.code === 11000) {
      return sendError(res, 'A workspace already exists for this agreement.', 409);
    }
    console.error('[workspaces] createWorkspace error:', err.message);
    return sendError(res, 'Failed to create project workspace', 500);
  }
}

/**
 * GET /api/workspaces/freelancer/:freelancerId
 * Returns active workspaces enriched with live task progress, deadline info,
 * and AGREED agreements ready to launch.
 */
export async function getFreelancerWorkspaces(req, res) {
  try {
    const freelancer = await resolveFreelancer(req.params.freelancerId, req);
    if (!freelancer) {
      return sendSuccess(
        res,
        { workspaces: [], readyAgreements: [], hasProfile: false },
        'No freelancer profile found'
      );
    }

    const [workspaces, agreedAgreements] = await Promise.all([
      ProjectWorkspace.find({ freelancerId: freelancer._id })
        .populate('projectId', 'title category clientInformation description deliverables')
        .populate('agreementId', 'finalBudget currency finalDeadline finalScope agreedDeliverables revision status')
        .sort({ updatedAt: -1 })
        .lean(),
      Agreement.find({ freelancerId: freelancer._id, status: 'AGREED' })
        .populate('projectId', 'title category clientInformation')
        .sort({ finalizedAt: -1 })
        .lean(),
    ]);

    const workspaceIds = workspaces.map((w) => w._id);
    const [allTasks, allMilestones, allExtensions] = await Promise.all([
      Task.find({ workspaceId: { $in: workspaceIds } }).select('workspaceId status deadline').lean(),
      Milestone.find({ workspaceId: { $in: workspaceIds } }).select('workspaceId status targetDate').lean(),
      DeadlineExtensionRequest.find({ workspaceId: { $in: workspaceIds } })
        .select('workspaceId status requestedAt requestedDeadline')
        .lean(),
    ]);

    const tasksByWs = new Map();
    for (const task of allTasks) {
      const key = String(task.workspaceId);
      if (!tasksByWs.has(key)) tasksByWs.set(key, []);
      tasksByWs.get(key).push(task);
    }

    const milestonesByWs = new Map();
    for (const ms of allMilestones) {
      const key = String(ms.workspaceId);
      if (!milestonesByWs.has(key)) milestonesByWs.set(key, []);
      milestonesByWs.get(key).push(ms);
    }

    const extByWs = new Map();
    for (const ext of allExtensions) {
      const key = String(ext.workspaceId);
      if (!extByWs.has(key)) extByWs.set(key, []);
      extByWs.get(key).push(ext);
    }

    const enrichedWorkspaces = workspaces.map((ws) => ({
      ...ws,
      progress: calculateTaskProgress(tasksByWs.get(String(ws._id)) || []),
      milestoneStats: calculateMilestoneSummary(milestonesByWs.get(String(ws._id)) || []),
      deadlineInfo: calculateDeadlineInfo({
        originalDeadline: ws.agreementId?.finalDeadline || ws.deadline,
        currentDeadline: ws.deadline,
        workspaceStatus: ws.status,
        extensionRequests: extByWs.get(String(ws._id)) || [],
      }),
    }));

    const usedAgreementIds = new Set(
      workspaces.map((w) => String(w.agreementId?._id || w.agreementId))
    );
    const readyAgreements = agreedAgreements.filter(
      (ag) => !usedAgreementIds.has(String(ag._id))
    );

    return sendSuccess(
      res,
      {
        workspaces: enrichedWorkspaces,
        readyAgreements,
        hasProfile: true,
        freelancerId: freelancer._id,
      },
      'Workspaces retrieved successfully'
    );
  } catch (err) {
    console.error('[workspaces] getFreelancerWorkspaces error:', err.message);
    return sendError(res, 'Failed to retrieve workspaces', 500);
  }
}

/**
 * GET /api/workspaces/:workspaceId
 * Complete project-centric workspace snapshot scoped strictly to this workspace & project.
 */
export async function getWorkspaceById(req, res) {
  try {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'Invalid workspace ID', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId)
      .populate('projectId', 'title description category clientInformation requiredSkills deliverables budget duration')
      .populate('agreementId')
      .populate('freelancerId', 'personalInfo professionalDetails userId')
      .lean();

    if (!workspace) {
      return sendError(res, 'Workspace not found', 404);
    }

    // Ownership verification: compare authenticated User ID against Freelancer.userId (not Freelancer._id)
    if (req.user?.id) {
      const ownerUserId = workspace.freelancerId?.userId
        ? String(workspace.freelancerId.userId)
        : null;
      if (ownerUserId) {
        if (ownerUserId !== String(req.user.id)) {
          return sendError(res, 'You are not authorized to access this project workspace.', 403);
        }
      } else {
        const currentFreelancer = await resolveFreelancer('current', req);
        if (
          !currentFreelancer ||
          String(workspace.freelancerId?._id || workspace.freelancerId) !== String(currentFreelancer._id)
        ) {
          return sendError(res, 'You are not authorized to access this project workspace.', 403);
        }
      }
    }

    const projectObjectId = workspace.projectId?._id || workspace.projectId;
    const [tasks, milestones, files, submissions, extensionRequests, reviews] = await Promise.all([
      Task.find({ workspaceId })
        .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
        .sort({ createdAt: -1 })
        .lean(),
      Milestone.find({ workspaceId }).sort({ targetDate: 1 }).lean(),
      FileAttachment.find({ workspaceId }).sort({ uploadedAt: -1 }).lean(),
      WorkSubmission.find({ workspaceId })
        .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
        .sort({ submittedAt: -1 })
        .lean(),
      DeadlineExtensionRequest.find({ workspaceId }).sort({ requestedAt: -1 }).lean(),
      projectObjectId
        ? Review.find({ projectId: projectObjectId }).sort({ createdAt: -1 }).lean()
        : Promise.resolve([]),
    ]);

    // Fetch strictly the negotiation linked to this workspace's agreement/proposal
    let negotiationData = null;
    let negotiationEvents = [];

    const negotiationQuery = workspace.agreementId?.proposalId
      ? { proposalId: workspace.agreementId.proposalId }
      : { projectId: workspace.projectId?._id, freelancerId: workspace.freelancerId?._id };

    const negotiation = await Negotiation.findOne(negotiationQuery)
      .populate('projectId', 'title description category budget duration requiredSkills deliverables clientInformation')
      .populate('proposalId', 'coverLetter proposedBudget estimatedDuration proposedApproach status submittedAt')
      .lean();

    if (negotiation) {
      const [messages, offers, events, agreements] = await Promise.all([
        NegotiationMessage.find({ negotiationId: negotiation._id }).sort({ createdAt: 1 }).lean(),
        NegotiationOffer.find({ negotiationId: negotiation._id }).sort({ revisionNumber: 1 }).lean(),
        NegotiationEvent.find({ negotiationId: negotiation._id }).sort({ createdAt: 1 }).lean(),
        Agreement.find({ negotiationId: negotiation._id }).sort({ revision: -1 }).lean(),
      ]);

      negotiationEvents = events;
      const activeAgreement =
        agreements.find((a) => String(a._id) === String(negotiation.activeAgreementId)) ||
        agreements[0] ||
        workspace.agreementId ||
        null;

      negotiationData = {
        negotiation,
        messages,
        offers,
        events,
        agreements,
        activeAgreement,
      };
    }

    const progress = calculateTaskProgress(tasks);
    const milestoneStats = calculateMilestoneSummary(milestones);
    const deadlineInfo = calculateDeadlineInfo({
      originalDeadline: workspace.agreementId?.finalDeadline || workspace.deadline,
      currentDeadline: workspace.deadline,
      workspaceStatus: workspace.status,
      extensionRequests,
    });
    const alerts = buildDeadlineAlerts({
      workspace,
      deadlineInfo,
      extensionRequests,
    });

    const upcomingDeadlines = [
      ...tasks
        .filter((t) => t.deadline && t.status !== 'COMPLETED')
        .map((t) => ({ id: t._id, type: 'Task', title: t.title, date: t.deadline, status: t.status })),
      ...milestones
        .filter((m) => m.targetDate && m.status !== 'COMPLETED')
        .map((m) => ({ id: m._id, type: 'Milestone', title: m.title, date: m.targetDate, status: m.status })),
    ]
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(0, 6);

    const activity = buildProjectActivity({
      workspace,
      tasks,
      milestones,
      submissions,
      negotiationEvents,
      extensionRequests,
    });

    return sendSuccess(
      res,
      {
        workspace,
        progress,
        milestoneStats,
        deadlineInfo,
        extensionRequests,
        alerts,
        tasks,
        milestones,
        files,
        submissions,
        negotiationData,
        reviews: reviews.map((r) => ({
          ...r,
          categoryRatings:
            r.categoryRatings instanceof Map
              ? Object.fromEntries(r.categoryRatings)
              : r.categoryRatings,
        })),
        upcomingDeadlines,
        activity,
      },
      'Workspace retrieved successfully'
    );
  } catch (err) {
    console.error('[workspaces] getWorkspaceById error:', err.message);
    return sendError(res, 'Failed to retrieve workspace', 500);
  }
}
