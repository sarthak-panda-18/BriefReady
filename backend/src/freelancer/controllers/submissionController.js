import mongoose from 'mongoose';
import WorkSubmission from '../models/WorkSubmission.js';
import ProjectWorkspace from '../models/ProjectWorkspace.js';
import FileAttachment from '../models/FileAttachment.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

/**
 * POST /api/submissions
 * Freelancer submits completed work for client review.
 * Always initializes status to SUBMITTED (never auto-approved).
 */
export async function createSubmission(req, res) {
  try {
    const { workspaceId, description, deliverables = [], attachmentIds = [] } = req.body || {};

    if (!workspaceId || !mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'A valid workspace ID is required', 400);
    }

    const workspace = await ProjectWorkspace.findById(workspaceId);
    if (!workspace) {
      return sendError(res, 'Workspace not found', 404);
    }

    const normalizedDeliverables = Array.isArray(deliverables)
      ? deliverables.map((d) => String(d).trim()).filter(Boolean)
      : String(deliverables)
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean);

    const validAttachmentIds = Array.isArray(attachmentIds)
      ? attachmentIds.filter((id) => mongoose.isValidObjectId(id))
      : [];

    const existingCount = await WorkSubmission.countDocuments({ workspaceId: workspace._id });

    const submission = await WorkSubmission.create({
      workspaceId: workspace._id,
      projectId: workspace.projectId,
      freelancerId: workspace.freelancerId,
      description: String(description ?? '').trim(),
      deliverables: normalizedDeliverables,
      attachments: validAttachmentIds,
      status: 'SUBMITTED',
      clientFeedback: '',
      revisionNumber: existingCount + 1,
    });

    if (validAttachmentIds.length > 0) {
      await FileAttachment.updateMany(
        { _id: { $in: validAttachmentIds }, workspaceId: workspace._id },
        { $set: { submissionId: submission._id } }
      );
    }

    const populated = await WorkSubmission.findById(submission._id)
      .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
      .lean();

    return sendSuccess(
      res,
      { submission: populated },
      'Work submitted for client review',
      201
    );
  } catch (err) {
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid submission data', 400, details);
    }
    console.error('[submissions] createSubmission error:', err.message);
    return sendError(res, 'Failed to submit work', 500);
  }
}

/**
 * GET /api/submissions/workspace/:workspaceId
 */
export async function getSubmissionsByWorkspace(req, res) {
  try {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
      return sendError(res, 'Invalid workspace ID', 400);
    }

    const submissions = await WorkSubmission.find({ workspaceId })
      .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
      .sort({ submittedAt: -1 })
      .lean();

    return sendSuccess(res, { submissions }, 'Submissions retrieved');
  } catch (err) {
    console.error('[submissions] getSubmissionsByWorkspace error:', err.message);
    return sendError(res, 'Failed to retrieve submissions', 500);
  }
}

/**
 * GET /api/submissions/:submissionId
 */
export async function getSubmissionById(req, res) {
  try {
    const { submissionId } = req.params;
    if (!mongoose.isValidObjectId(submissionId)) {
      return sendError(res, 'Invalid submission ID', 400);
    }

    const submission = await WorkSubmission.findById(submissionId)
      .populate('attachments', 'originalName mimeType sizeBytes uploadedAt')
      .lean();

    if (!submission) {
      return sendError(res, 'Submission not found', 404);
    }

    return sendSuccess(res, { submission }, 'Submission retrieved');
  } catch (err) {
    console.error('[submissions] getSubmissionById error:', err.message);
    return sendError(res, 'Failed to retrieve submission', 500);
  }
}

/**
 * PATCH /api/submissions/:submissionId/resubmit
 * Allowed only when status is REVISION_REQUESTED.
 */
export async function resubmitWork(req, res) {
  try {
    const { submissionId } = req.params;
    if (!mongoose.isValidObjectId(submissionId)) {
      return sendError(res, 'Invalid submission ID', 400);
    }

    const submission = await WorkSubmission.findById(submissionId);
    if (!submission) {
      return sendError(res, 'Submission not found', 404);
    }

    if (submission.status !== 'REVISION_REQUESTED') {
      return sendError(
        res,
        `Cannot resubmit a submission with status "${submission.status}". Resubmission is only permitted after a revision request.`,
        400
      );
    }

    const { description, deliverables, attachmentIds } = req.body || {};

    if (description !== undefined) {
      submission.description = String(description).trim();
    }
    if (deliverables !== undefined) {
      submission.deliverables = Array.isArray(deliverables)
        ? deliverables.map((d) => String(d).trim()).filter(Boolean)
        : String(deliverables)
            .split('\n')
            .map((d) => d.trim())
            .filter(Boolean);
    }
    if (Array.isArray(attachmentIds)) {
      submission.attachments = attachmentIds.filter((id) => mongoose.isValidObjectId(id));
    }

    submission.status = 'SUBMITTED';
    submission.revisionNumber += 1;
    submission.submittedAt = new Date();
    await submission.save();

    await submission.populate('attachments', 'originalName mimeType sizeBytes uploadedAt');

    return sendSuccess(res, { submission }, 'Revised work resubmitted for client review');
  } catch (err) {
    console.error('[submissions] resubmitWork error:', err.message);
    return sendError(res, 'Failed to resubmit work', 500);
  }
}
