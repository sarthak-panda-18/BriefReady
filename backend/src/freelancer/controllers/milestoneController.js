import mongoose from 'mongoose';
import Milestone, { MILESTONE_STATUSES } from '../models/Milestone.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import { calculateMilestoneSummary } from '../utils/progressCalculator.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

async function getStats(workspaceId) {
  const milestones = await Milestone.find({ workspaceId }).select('status').lean();
  return calculateMilestoneSummary(milestones);
}

/**
 * POST /api/milestones
 */
export async function createMilestone(req, res) {
  try {
    const { workspaceId, title, description = '', targetDate, deliverables = [] } =
      req.body || {};

    if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'A valid workspace ID is required', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId);
    if (!workspace) {
      return sendError(res, 'Workspace not found', 404);
    }

    const date = new Date(targetDate);
    if (!targetDate || Number.isNaN(date.getTime())) {
      return sendError(res, 'A valid target date is required', 400);
    }

    const normalizedDeliverables = Array.isArray(deliverables)
      ? deliverables.map((d) => String(d).trim()).filter(Boolean)
      : String(deliverables)
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean);

    const milestone = await Milestone.create({
      workspaceId: workspace._id,
      title: String(title ?? '').trim(),
      description: String(description ?? '').trim(),
      targetDate: date,
      deliverables: normalizedDeliverables,
      status: 'PENDING',
    });

    const milestoneStats = await getStats(workspace._id);
    return sendSuccess(res, { milestone, milestoneStats }, 'Milestone created', 201);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid milestone data', 400, details);
    }
    console.error('[milestones] createMilestone error:', err.message);
    return sendError(res, 'Failed to create milestone', 500);
  }
}

/**
 * GET /api/milestones/workspace/:workspaceId
 */
export async function getMilestonesByWorkspace(req, res) {
  try {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'Invalid workspace ID', 400);
    }

    const milestones = await Milestone.find({ workspaceId }).sort({ targetDate: 1 }).lean();
    const milestoneStats = calculateMilestoneSummary(milestones);

    return sendSuccess(res, { milestones, milestoneStats }, 'Milestones retrieved');
  } catch (err) {
    console.error('[milestones] getMilestonesByWorkspace error:', err.message);
    return sendError(res, 'Failed to retrieve milestones', 500);
  }
}

/**
 * PUT /api/milestones/:milestoneId
 */
export async function updateMilestone(req, res) {
  try {
    const { milestoneId } = req.params;
    if (!mongoose.isValidObjectId(milestoneId)) {
      return sendError(res, 'Invalid milestone ID', 400);
    }

    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) {
      return sendError(res, 'Milestone not found', 404);
    }

    const { title, description, targetDate, deliverables } = req.body || {};

    if (title !== undefined) milestone.title = String(title).trim();
    if (description !== undefined) milestone.description = String(description).trim();
    if (targetDate !== undefined) {
      const d = new Date(targetDate);
      if (Number.isNaN(d.getTime())) {
        return sendError(res, 'Invalid target date', 400);
      }
      milestone.targetDate = d;
    }
    if (deliverables !== undefined) {
      milestone.deliverables = Array.isArray(deliverables)
        ? deliverables.map((d) => String(d).trim()).filter(Boolean)
        : String(deliverables)
            .split('\n')
            .map((d) => d.trim())
            .filter(Boolean);
    }

    await milestone.save();
    const milestoneStats = await getStats(milestone.workspaceId);

    return sendSuccess(res, { milestone, milestoneStats }, 'Milestone updated');
  } catch (err) {
    console.error('[milestones] updateMilestone error:', err.message);
    return sendError(res, 'Failed to update milestone', 500);
  }
}

/**
 * PATCH /api/milestones/:milestoneId/status
 * Explicit milestone status update — never triggered automatically by arbitrary task completion.
 */
export async function updateMilestoneStatus(req, res) {
  try {
    const { milestoneId } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(milestoneId)) {
      return sendError(res, 'Invalid milestone ID', 400);
    }

    if (!MILESTONE_STATUSES.includes(status)) {
      return sendError(
        res,
        `Invalid milestone status "${status}". Allowed: ${MILESTONE_STATUSES.join(', ')}.`,
        400
      );
    }

    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) {
      return sendError(res, 'Milestone not found', 404);
    }

    milestone.status = status;
    milestone.completedAt = status === 'COMPLETED' ? new Date() : null;
    await milestone.save();

    const milestoneStats = await getStats(milestone.workspaceId);
    return sendSuccess(res, { milestone, milestoneStats }, 'Milestone status updated');
  } catch (err) {
    console.error('[milestones] updateMilestoneStatus error:', err.message);
    return sendError(res, 'Failed to update milestone status', 500);
  }
}
