import mongoose from 'mongoose';
import Proposal from '../models/Proposal.js';
import Project from '../models/Project.js';
import Freelancer from '../models/Freelancer.js';
import Negotiation from '../models/Negotiation.js';
import NegotiationEvent from '../models/NegotiationEvent.js';
import { createNotification } from '../services/notificationService.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

async function resolveFreelancer(freelancerId) {
  if (!freelancerId || freelancerId === 'current') {
    return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY });
  }
  if (!mongoose.isValidObjectId(freelancerId)) {
    return null;
  }
  return Freelancer.findById(freelancerId);
}

/**
 * POST /api/proposals
 */
export async function submitProposal(req, res) {
  try {
    const {
      projectId,
      freelancerId,
      coverLetter,
      proposedBudget,
      estimatedDuration,
      proposedApproach,
      relevantPortfolioProjects = [],
    } = req.body || {};

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return sendError(res, 'A valid project ID is required', 400);
    }

    const [project, freelancer] = await Promise.all([
      Project.findById(projectId),
      resolveFreelancer(freelancerId || req.user?.id || 'current'),
    ]);

    if (!project) {
      return sendError(res, 'Project not found', 404);
    }

    if (project.status !== 'OPEN') {
      return sendError(res, 'This project is no longer accepting proposals', 400);
    }

    if (!freelancer) {
      return sendError(
        res,
        'Please create your freelancer profile before submitting a proposal.',
        400
      );
    }

    // Explicit duplicate check before insert for a crisp error message
    const existing = await Proposal.findOne({
      projectId: project._id,
      freelancerId: freelancer._id,
    });
    if (existing) {
      return sendError(
        res,
        'You have already submitted a proposal for this project.',
        409
      );
    }

    // Keep only valid portfolio references belonging to the freelancer's saved portfolio
    const allowedPortfolioIds = new Map(
      (freelancer.portfolio || []).map((item) => [String(item._id), item])
    );
    const validatedPortfolio = Array.isArray(relevantPortfolioProjects)
      ? relevantPortfolioProjects
          .map((ref) => {
            const id = String(ref?.portfolioItemId || ref || '');
            const matched = allowedPortfolioIds.get(id);
            if (!matched) return null;
            return {
              portfolioItemId: String(matched._id),
              title: matched.title,
              projectUrl: matched.projectUrl || '',
              verificationStatus: matched.verificationStatus || 'External Portfolio',
            };
          })
          .filter(Boolean)
      : [];

    const budgetNumber = Number(proposedBudget);

    const proposal = await Proposal.create({
      projectId: project._id,
      freelancerId: freelancer._id,
      coverLetter: String(coverLetter ?? '').trim(),
      proposedBudget: Number.isFinite(budgetNumber) ? budgetNumber : proposedBudget,
      estimatedDuration: String(estimatedDuration ?? '').trim(),
      proposedApproach: String(proposedApproach ?? '').trim(),
      relevantPortfolioProjects: validatedPortfolio,
      // Always enforce PENDING server-side on creation
      status: 'PENDING',
    });

    const populated = await Proposal.findById(proposal._id)
      .populate('projectId', 'title category budget duration status clientInformation')
      .lean();

    if (project.clientInformation?.name) {
      await createNotification({
        recipientId: project.clientInformation.name,
        recipientRole: 'CLIENT',
        senderId: freelancer._id,
        projectId: project._id,
        type: 'NEW_PROPOSAL',
        title: 'New Proposal Received',
        message: `A freelancer submitted a proposal for "${project.title}".`,
        link: `/projects/${project._id}`,
        dedupeKey: `proposal:${proposal._id}:NEW_PROPOSAL`,
      });
    }

    return sendSuccess(
      res,
      { proposal: populated },
      'Proposal submitted successfully',
      201
    );
  } catch (err) {
    if (err.code === 11000) {
      return sendError(
        res,
        'You have already submitted a proposal for this project.',
        409
      );
    }
    if (err.name === 'ValidationError' || err.name === 'CastError') {
      const details = Object.values(err.errors || {}).map((e) => e.message);
      return sendError(res, details[0] || 'Invalid proposal data', 400, details);
    }
    console.error('[proposals] submitProposal error:', err.message);
    return sendError(res, 'Failed to submit proposal', 500);
  }
}

/**
 * GET /api/proposals/freelancer/:freelancerId
 */
export async function getFreelancerProposals(req, res) {
  try {
    const freelancer = await resolveFreelancer(req.params.freelancerId);
    if (!freelancer) {
      return sendSuccess(
        res,
        { proposals: [], hasProfile: false },
        'No freelancer profile found'
      );
    }

    const proposals = await Proposal.find({ freelancerId: freelancer._id })
      .populate('projectId', 'title category budget duration status clientInformation')
      .sort({ submittedAt: -1 })
      .lean();

    // Attach lightweight negotiation summary IDs & statuses
    const negotiations = await Negotiation.find({
      proposalId: { $in: proposals.map((p) => p._id) },
    })
      .select('proposalId status currentRevision activeAgreementId')
      .lean();

    const negMap = new Map(negotiations.map((n) => [String(n.proposalId), n]));
    const enriched = proposals.map((proposal) => ({
      ...proposal,
      negotiation: negMap.get(String(proposal._id)) || null,
    }));

    return sendSuccess(
      res,
      { proposals: enriched, hasProfile: true, freelancerId: freelancer._id },
      'Proposals retrieved successfully'
    );
  } catch (err) {
    console.error('[proposals] getFreelancerProposals error:', err.message);
    return sendError(res, 'Failed to retrieve proposals', 500);
  }
}

/**
 * GET /api/proposals/:proposalId
 */
export async function getProposalById(req, res) {
  try {
    const { proposalId } = req.params;
    if (!mongoose.isValidObjectId(proposalId)) {
      return sendError(res, 'Invalid proposal ID', 400);
    }

    const proposal = await Proposal.findById(proposalId)
      .populate(
        'projectId',
        'title description category budget duration experienceLevel requiredSkills clientInformation deliverables status'
      )
      .populate('freelancerId', 'personalInfo professionalDetails')
      .lean();

    if (!proposal) {
      return sendError(res, 'Proposal not found', 404);
    }

    const negotiation = await Negotiation.findOne({ proposalId: proposal._id })
      .select('status currentRevision activeAgreementId agreedBudget agreedDeadline')
      .lean();

    return sendSuccess(
      res,
      {
        proposal: {
          ...proposal,
          negotiation: negotiation || null,
        },
      },
      'Proposal retrieved successfully'
    );
  } catch (err) {
    console.error('[proposals] getProposalById error:', err.message);
    return sendError(res, 'Failed to retrieve proposal', 500);
  }
}

/**
 * PATCH /api/proposals/:proposalId/withdraw
 * Only PENDING or UNDER_REVIEW proposals may be withdrawn.
 */
export async function withdrawProposal(req, res) {
  try {
    const { proposalId } = req.params;
    if (!mongoose.isValidObjectId(proposalId)) {
      return sendError(res, 'Invalid proposal ID', 400);
    }

    const proposal = await Proposal.findById(proposalId);
    if (!proposal) {
      return sendError(res, 'Proposal not found', 404);
    }

    if (!['PENDING', 'UNDER_REVIEW'].includes(proposal.status)) {
      return sendError(
        res,
        `Cannot withdraw a proposal with status "${proposal.status}".`,
        400
      );
    }

    const previousStatus = proposal.status;
    proposal.status = 'WITHDRAWN';
    proposal.withdrawnAt = new Date();
    await proposal.save();

    const negotiation = await Negotiation.findOne({ proposalId: proposal._id });
    if (negotiation && !['AGREED', 'CLOSED', 'CANCELLED'].includes(negotiation.status)) {
      negotiation.status = 'CANCELLED';
      await negotiation.save();

      await NegotiationEvent.create({
        negotiationId: negotiation._id,
        eventType: 'PROPOSAL_WITHDRAWN',
        actorRole: 'FREELANCER',
        actorId: String(proposal.freelancerId),
        previousValue: previousStatus,
        newValue: 'WITHDRAWN',
        relatedEntityType: 'PROPOSAL',
        relatedEntityId: String(proposal._id),
        summary: 'Freelancer withdrew the proposal.',
      });
    }

    return sendSuccess(res, { proposal }, 'Proposal withdrawn successfully');
  } catch (err) {
    console.error('[proposals] withdrawProposal error:', err.message);
    return sendError(res, 'Failed to withdraw proposal', 500);
  }
}
