import mongoose from 'mongoose';
import DeadlineExtensionRequest from '../models/DeadlineExtensionRequest.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import Agreement from '../models/Agreement.js';
import Freelancer from '../models/Freelancer.js';
import {
  buildDeadlineAlerts,
  calculateDeadlineInfo,
} from '../utils/deadlineCalculator.js';
import { createNotification } from '../services/notificationService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

async function resolveCurrentFreelancer(req) {
  if (req.user?.id && mongoose.isValidObjectId(req.user.id)) {
    return Freelancer.findOne({ userId: req.user.id }).lean();
  }
  return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY }).lean();
}

function isClientActor(req) {
  return req.user?.role?.toUpperCase() === 'CLIENT';
}

/**
 * POST /api/deadline-extensions
 * Freelancer submits a deadline extension request (always starts as PENDING).
 */
export async function createExtensionRequest(req, res) {
  try {
    const {
      workspaceId,
      requestedDeadline,
      reason,
      additionalExplanation = '',
    } = req.body || {};

    if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'A valid workspace ID is required.', 400);
    }

    const freelancer = await resolveCurrentFreelancer(req);
    if (!freelancer) {
      return sendError(res, 'Freelancer profile not found.', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId);
    if (!workspace) {
      return sendError(res, 'Project workspace not found.', 404);
    }

    // Authorization check
    if (String(workspace.freelancerId) !== String(freelancer._id)) {
      return sendError(
        res,
        'You are not authorized to request a deadline extension for this project.',
        403
      );
    }

    if (workspace.status === 'COMPLETED' || workspace.status === 'CANCELLED') {
      return sendError(
        res,
        `Cannot request a deadline extension for a ${workspace.status.toLowerCase()} project.`,
        400
      );
    }

    const agreement = await Agreement.findById(workspace.agreementId);
    if (!agreement || agreement.status !== 'AGREED') {
      return sendError(
        res,
        'This project does not have an approved final agreement.',
        400
      );
    }

    const requestedDate = new Date(requestedDeadline);
    if (!requestedDeadline || Number.isNaN(requestedDate.getTime())) {
      return sendError(res, 'Please provide a valid requested deadline date.', 400);
    }

    const currentDeadline = new Date(workspace.deadline);
    if (requestedDate.getTime() <= currentDeadline.getTime()) {
      return sendError(
        res,
        'Requested new deadline must be later than the current approved project deadline.',
        400
      );
    }

    const existingPending = await DeadlineExtensionRequest.findOne({
      workspaceId: workspace._id,
      status: 'PENDING',
    });
    if (existingPending) {
      return sendError(
        res,
        'A pending deadline extension request already exists for this project.',
        409
      );
    }

    const request = await DeadlineExtensionRequest.create({
      workspaceId: workspace._id,
      projectId: workspace.projectId,
      agreementId: agreement._id,
      freelancerId: freelancer._id,
      clientId: workspace.clientId,
      previousDeadline: currentDeadline,
      requestedDeadline: requestedDate,
      reason: String(reason ?? '').trim(),
      additionalExplanation: String(additionalExplanation ?? '').trim(),
      // Always PENDING until an authorized client decides
      status: 'PENDING',
    });

    await createNotification({
      recipientId: workspace.clientId,
      recipientRole: 'CLIENT',
      senderId: freelancer._id,
      projectId: workspace.projectId,
      type: 'DEADLINE_EXTENSION_REQUESTED',
      title: 'Deadline Extension Requested',
      message: 'A freelancer requested a project deadline extension.',
      link: `/freelancer/deadlines`,
      dedupeKey: `ext:${request._id}:REQUESTED`,
    });

    return sendSuccess(
      res,
      { extensionRequest: request },
      'Deadline extension request submitted and awaiting client approval.',
      201
    );
  } catch (err) {
    if (err.code === 11000) {
      return sendError(
        res,
        'A pending deadline extension request already exists for this project.',
        409
      );
    }
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid extension request data.', 400, details);
    }
    console.error('[deadline-extensions] create error:', err.message);
    return sendError(res, 'Failed to submit deadline extension request.', 500);
  }
}

/**
 * GET /api/deadline-extensions/freelancer
 * Lists all extension requests, workspace deadline summaries, and deduplicated alerts.
 */
export async function getFreelancerExtensions(req, res) {
  try {
    const freelancer = await resolveCurrentFreelancer(req);
    if (!freelancer) {
      return sendSuccess(
        res,
        { requests: [], workspaces: [], alerts: [], hasProfile: false },
        'No freelancer profile found'
      );
    }

    const [requests, workspaces] = await Promise.all([
      DeadlineExtensionRequest.find({ freelancerId: freelancer._id })
        .populate('projectId', 'title category clientInformation')
        .sort({ requestedAt: -1 })
        .lean(),
      ProjectWorkspace.find({ freelancerId: freelancer._id })
        .populate('projectId', 'title category clientInformation')
        .populate('agreementId', 'finalDeadline status')
        .sort({ deadline: 1 })
        .lean(),
    ]);

    const reqsByWs = new Map();
    for (const r of requests) {
      const key = String(r.workspaceId);
      if (!reqsByWs.has(key)) reqsByWs.set(key, []);
      reqsByWs.get(key).push(r);
    }

    const alerts = [];
    const workspaceDeadlines = workspaces.map((ws) => {
      const wsReqs = reqsByWs.get(String(ws._id)) || [];
      const deadlineInfo = calculateDeadlineInfo({
        originalDeadline: ws.agreementId?.finalDeadline || ws.deadline,
        currentDeadline: ws.deadline,
        workspaceStatus: ws.status,
        extensionRequests: wsReqs,
      });
      alerts.push(
        ...buildDeadlineAlerts({
          workspace: ws,
          deadlineInfo,
          extensionRequests: wsReqs,
        })
      );
      return {
        workspaceId: ws._id,
        projectId: ws.projectId?._id,
        projectTitle: ws.projectId?.title || 'Project',
        workspaceStatus: ws.status,
        deadlineInfo,
      };
    });

    return sendSuccess(
      res,
      {
        requests,
        workspaces: workspaceDeadlines,
        alerts,
        hasProfile: true,
      },
      'Deadline extension data retrieved'
    );
  } catch (err) {
    console.error('[deadline-extensions] getFreelancerExtensions error:', err.message);
    return sendError(res, 'Failed to retrieve deadline extension requests.', 500);
  }
}

/**
 * GET /api/deadline-extensions/client
 * Client-side integration endpoint.
 */
export async function getClientExtensions(req, res) {
  try {
    if (!isClientActor(req)) {
      return sendError(
        res,
        'Client authorization is required to view client deadline extension requests.',
        403
      );
    }

    const requests = await DeadlineExtensionRequest.find({
      clientId: String(req.user.id),
    })
      .populate('projectId', 'title category')
      .populate('freelancerId', 'personalInfo professionalDetails')
      .sort({ requestedAt: -1 })
      .lean();

    return sendSuccess(res, { requests }, 'Client extension requests retrieved');
  } catch (err) {
    console.error('[deadline-extensions] getClientExtensions error:', err.message);
    return sendError(res, 'Failed to retrieve client extension requests.', 500);
  }
}

/**
 * GET /api/deadline-extensions/:id
 */
export async function getExtensionById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid extension request ID.', 400);
    }

    const request = await DeadlineExtensionRequest.findById(id)
      .populate('projectId', 'title category clientInformation')
      .lean();

    if (!request) {
      return sendError(res, 'Extension request not found.', 404);
    }

    return sendSuccess(res, { extensionRequest: request }, 'Extension request retrieved');
  } catch (err) {
    console.error('[deadline-extensions] getExtensionById error:', err.message);
    return sendError(res, 'Failed to retrieve extension request.', 500);
  }
}

/**
 * PATCH /api/deadline-extensions/:id/withdraw
 */
export async function withdrawExtensionRequest(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid extension request ID.', 400);
    }

    const freelancer = await resolveCurrentFreelancer(req);
    const request = await DeadlineExtensionRequest.findById(id);
    if (!request) {
      return sendError(res, 'Extension request not found.', 404);
    }

    if (freelancer && String(request.freelancerId) !== String(freelancer._id)) {
      return sendError(res, 'You are not authorized to withdraw this request.', 403);
    }

    if (request.status !== 'PENDING') {
      return sendError(
        res,
        `Cannot withdraw an extension request with status "${request.status}".`,
        400
      );
    }

    request.status = 'WITHDRAWN';
    request.decidedAt = new Date();
    await request.save();

    return sendSuccess(res, { extensionRequest: request }, 'Extension request withdrawn.');
  } catch (err) {
    console.error('[deadline-extensions] withdraw error:', err.message);
    return sendError(res, 'Failed to withdraw extension request.', 500);
  }
}

/**
 * PATCH /api/deadline-extensions/:id/approve
 * STRICTLY CLIENT ONLY — freelancers can never approve their own extension requests.
 * Updates ProjectWorkspace.deadline while leaving Agreement.finalDeadline (original) untouched.
 */
export async function approveExtensionRequest(req, res) {
  try {
    if (!isClientActor(req)) {
      return sendError(
        res,
        'Only an authorized client can approve a deadline extension request.',
        403
      );
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid extension request ID.', 400);
    }

    const request = await DeadlineExtensionRequest.findById(id);
    if (!request) {
      return sendError(res, 'Extension request not found.', 404);
    }

    if (request.status !== 'PENDING') {
      return sendError(
        res,
        `Extension request has already been ${request.status.toLowerCase()}.`,
        400
      );
    }

    const workspace = await ProjectWorkspace.findById(request.workspaceId);
    if (!workspace) {
      return sendError(res, 'Associated workspace not found.', 404);
    }

    // Update current approved deadline; NEVER overwrite Agreement.finalDeadline
    workspace.deadline = request.requestedDeadline;
    await workspace.save();

    request.status = 'APPROVED';
    request.decidedAt = new Date();
    request.decidedBy = String(req.user.id);
    await request.save();

    await createNotification({
      recipientId: request.freelancerId,
      recipientRole: 'FREELANCER',
      senderId: req.user.id,
      projectId: request.projectId,
      type: 'DEADLINE_EXTENSION_APPROVED',
      title: 'Deadline Extension Approved',
      message: 'Your deadline extension request was approved by the client.',
      link: `/freelancer/my-projects/${request.workspaceId}`,
      dedupeKey: `ext:${request._id}:APPROVED`,
    });

    return sendSuccess(
      res,
      { extensionRequest: request, workspace },
      'Deadline extension approved and current project deadline updated.'
    );
  } catch (err) {
    console.error('[deadline-extensions] approve error:', err.message);
    return sendError(res, 'Failed to approve extension request.', 500);
  }
}

/**
 * PATCH /api/deadline-extensions/:id/reject
 * STRICTLY CLIENT ONLY — preserves current approved deadline and records rejection reason.
 */
export async function rejectExtensionRequest(req, res) {
  try {
    if (!isClientActor(req)) {
      return sendError(
        res,
        'Only an authorized client can reject a deadline extension request.',
        403
      );
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid extension request ID.', 400);
    }

    const rejectionReason = String(req.body?.rejectionReason ?? '').trim();
    if (!rejectionReason) {
      return sendError(res, 'A rejection reason is required.', 400);
    }

    const request = await DeadlineExtensionRequest.findById(id);
    if (!request) {
      return sendError(res, 'Extension request not found.', 404);
    }

    if (request.status !== 'PENDING') {
      return sendError(
        res,
        `Extension request has already been ${request.status.toLowerCase()}.`,
        400
      );
    }

    request.status = 'REJECTED';
    request.rejectionReason = rejectionReason;
    request.decidedAt = new Date();
    request.decidedBy = String(req.user.id);
    await request.save();

    await createNotification({
      recipientId: request.freelancerId,
      recipientRole: 'FREELANCER',
      senderId: req.user.id,
      projectId: request.projectId,
      type: 'DEADLINE_EXTENSION_REJECTED',
      title: 'Deadline Extension Rejected',
      message: `Your deadline extension request was rejected: ${rejectionReason}`,
      link: `/freelancer/my-projects/${request.workspaceId}`,
      dedupeKey: `ext:${request._id}:REJECTED`,
    });

    return sendSuccess(
      res,
      { extensionRequest: request },
      'Deadline extension rejected; current deadline unchanged.'
    );
  } catch (err) {
    console.error('[deadline-extensions] reject error:', err.message);
    return sendError(res, 'Failed to reject extension request.', 500);
  }
}

/**
 * GET /api/projects/:id/deadline
 * Returns original agreed deadline, current approved deadline, status, and extension history.
 */
export async function getProjectDeadline(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return sendError(res, 'Invalid project ID.', 400);
    }

    const workspace = await ProjectWorkspace.findOne({ projectId: id })
      .populate('projectId', 'title')
      .populate('agreementId', 'finalDeadline status')
      .sort({ createdAt: -1 })
      .lean();

    if (!workspace) {
      return sendSuccess(
        res,
        { hasWorkspace: false, deadlineInfo: null, extensionRequests: [], alerts: [] },
        'No active workspace found for this project'
      );
    }

    const extensionRequests = await DeadlineExtensionRequest.find({
      workspaceId: workspace._id,
    })
      .sort({ requestedAt: -1 })
      .lean();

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

    return sendSuccess(
      res,
      {
        hasWorkspace: true,
        workspaceId: workspace._id,
        deadlineInfo,
        extensionRequests,
        alerts,
      },
      'Project deadline information retrieved'
    );
  } catch (err) {
    console.error('[projects] getProjectDeadline error:', err.message);
    return sendError(res, 'Failed to retrieve project deadline information.', 500);
  }
}
