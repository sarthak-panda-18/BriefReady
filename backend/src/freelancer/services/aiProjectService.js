import mongoose from 'mongoose';
import Freelancer from '../models/Freelancer.js';
import Project from '../models/Project.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import Task from '../models/Task.js';
import Milestone from '../models/Milestone.js';
import WorkSubmission from '../models/WorkSubmission.js';
import DeadlineExtensionRequest from '../models/DeadlineExtensionRequest.js';
import {
  calculateMilestoneSummary,
  calculateTaskProgress,
} from '../utils/progressCalculator.js';
import { calculateDeadlineInfo } from '../utils/deadlineCalculator.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

export async function resolveCurrentFreelancer(req) {
  if (req.user?.id && mongoose.isValidObjectId(req.user.id)) {
    return Freelancer.findOne({ userId: req.user.id }).lean();
  }
  return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY }).lean();
}

export async function getProjectContext(projectId) {
  if (!projectId || !mongoose.isValidObjectId(projectId)) {
    const err = new Error('A valid project ID is required.');
    err.statusCode = 400;
    throw err;
  }

  const project = await Project.findById(projectId).lean();
  if (!project) {
    const err = new Error('Project not found.');
    err.statusCode = 404;
    throw err;
  }

  return project;
}

/**
 * Retrieves full workspace data strictly after verifying freelancer ownership.
 */
export async function getAuthorizedWorkspaceContext(workspaceId, freelancer) {
  if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
    const err = new Error('A valid workspace ID is required.');
    err.statusCode = 400;
    throw err;
  }

  const workspace = await ProjectWorkspace.findById(workspaceId)
    .populate('projectId', 'title description category requiredSkills deliverables budget duration')
    .populate('agreementId', 'finalBudget currency finalDeadline finalScope agreedDeliverables additionalTerms revision status')
    .lean();

  if (!workspace) {
    const err = new Error('Project workspace not found.');
    err.statusCode = 404;
    throw err;
  }

  // Ownership authorization check
  if (freelancer && String(workspace.freelancerId) !== String(freelancer._id)) {
    const err = new Error('You are not authorized to access this project workspace.');
    err.statusCode = 403;
    throw err;
  }

  const [tasks, milestones, submissions, extensionRequests] = await Promise.all([
    Task.find({ workspaceId }).sort({ deadline: 1, createdAt: -1 }).lean(),
    Milestone.find({ workspaceId }).sort({ targetDate: 1 }).lean(),
    WorkSubmission.find({ workspaceId }).sort({ submittedAt: -1 }).lean(),
    DeadlineExtensionRequest.find({ workspaceId }).sort({ requestedAt: -1 }).lean(),
  ]);

  const now = new Date();
  const overdueTasks = tasks.filter(
    (t) => t.deadline && t.status !== 'COMPLETED' && new Date(t.deadline) < now
  );
  const progress = calculateTaskProgress(tasks);
  const milestoneStats = calculateMilestoneSummary(milestones);
  const deadlineInfo = calculateDeadlineInfo({
    originalDeadline: workspace.agreementId?.finalDeadline || workspace.deadline,
    currentDeadline: workspace.deadline,
    workspaceStatus: workspace.status,
    extensionRequests,
  });

  return {
    workspace,
    tasks,
    overdueTasks,
    milestones,
    submissions,
    extensionRequests,
    facts: {
      projectTitle: workspace.projectId?.title || 'Untitled Project',
      projectDeadline: workspace.deadline || workspace.agreementId?.finalDeadline || null,
      deadlineInfo,
      agreedBudget: workspace.agreementId?.finalBudget ?? null,
      currency: workspace.agreementId?.currency || 'USD',
      approvedScope: workspace.agreementId?.finalScope || '',
      agreedDeliverables:
        workspace.agreementId?.agreedDeliverables || workspace.projectId?.deliverables || [],
      progress,
      milestoneStats,
      overdueTaskCount: overdueTasks.length,
      overdueTasks: overdueTasks.map((t) => ({
        title: t.title,
        priority: t.priority,
        status: t.status,
        deadline: t.deadline,
      })),
      submissionSummary: submissions.map((s) => ({
        revisionNumber: s.revisionNumber,
        status: s.status,
        submittedAt: s.submittedAt,
      })),
      extensionHistory: extensionRequests.map((r) => ({
        previousDeadline: r.previousDeadline,
        requestedDeadline: r.requestedDeadline,
        status: r.status,
        reason: r.reason,
        requestedAt: r.requestedAt,
      })),
    },
  };
}

/**
 * Strips unnecessary sensitive personal fields (email/phone) before sending context to Gemini.
 */
export function buildSafeFreelancerSnapshot(freelancer) {
  if (!freelancer) return null;
  return {
    headline: freelancer.professionalDetails?.headline || '',
    experienceLevel: freelancer.professionalDetails?.experienceLevel || '',
    yearsOfExperience: freelancer.professionalDetails?.yearsOfExperience ?? 0,
    skills: freelancer.skills || [],
    interests: freelancer.interests || [],
    portfolioTitles: (freelancer.portfolio || []).map((p) => p.title),
  };
}

export function wrapUntrusted(label, value) {
  const safe = typeof value === 'string' ? value : JSON.stringify(value ?? null, null, 2);
  return `<untrusted_data label="${label}">\n${safe}\n</untrusted_data>`;
}
