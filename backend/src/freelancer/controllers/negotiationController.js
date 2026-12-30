import mongoose from 'mongoose';
import Negotiation from '../models/Negotiation.js';
import NegotiationMessage from '../models/NegotiationMessage.js';
import NegotiationOffer from '../models/NegotiationOffer.js';
import NegotiationEvent from '../models/NegotiationEvent.js';
import Agreement from '../models/Agreement.js';
import Proposal from '../models/Proposal.js';
import Freelancer from '../models/Freelancer.js';
import {
  canTransitionNegotiation,
  isNegotiationTerminal,
} from '../utils/negotiationLifecycle.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const DEV_PROFILE_KEY = 'dev-standalone-freelancer';

async function resolveFreelancer(freelancerId) {
  if (!freelancerId || freelancerId === 'current') {
    return Freelancer.findOne({ devProfileKey: DEV_PROFILE_KEY });
  }
  if (!mongoose.isValidObjectId(freelancerId)) return null;
  return Freelancer.findById(freelancerId);
}

/**
 * Resolves the actor role from authenticated user context.
 * In standalone mode (no shared auth yet), API requests act strictly as FREELANCER
 * so freelancers can never spoof client approvals or counteroffers.
 */
function getActor(req, fallbackId = 'dev-freelancer') {
  const role = req.user?.role?.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER';
  const id = String(req.user?.id || fallbackId);
  const name = req.user?.name || (role === 'CLIENT' ? 'Client' : 'Freelancer');
  return { role, id, name };
}

/**
 * POST /api/negotiations
 * Starts a negotiation workspace for a valid proposal.
 */
export async function createNegotiation(req, res) {
  try {
    const { proposalId } = req.body || {};
    if (!proposalId || !mongoose.isValidObjectId(proposalId)) {
      return sendError(res, 'A valid proposal ID is required', 400);
    }

    const proposal = await Proposal.findById(proposalId).populate('projectId');
    if (!proposal) {
      return sendError(res, 'Proposal not found', 404);
    }

    if (['REJECTED', 'WITHDRAWN'].includes(proposal.status)) {
      return sendError(
        res,
        `Cannot start negotiation for a proposal with status "${proposal.status}".`,
        400
      );
    }

    const existing = await Negotiation.findOne({ proposalId: proposal._id });
    if (existing) {
      return sendSuccess(
        res,
        { negotiation: existing, alreadyExists: true },
        'Negotiation already exists for this proposal'
      );
    }

    const actor = getActor(req, proposal.freelancerId);

    const negotiation = await Negotiation.create({
      proposalId: proposal._id,
      projectId: proposal.projectId._id,
      freelancerId: proposal.freelancerId,
      clientId: proposal.projectId.clientInformation?.name || null,
      status: 'ACTIVE',
      currentRevision: 0,
    });

    proposal.status = 'NEGOTIATING';
    await proposal.save();

    await Promise.all([
      NegotiationEvent.create({
        negotiationId: negotiation._id,
        eventType: 'NEGOTIATION_STARTED',
        actorRole: actor.role,
        actorId: actor.id,
        previousValue: null,
        newValue: 'ACTIVE',
        relatedEntityType: 'NEGOTIATION',
        relatedEntityId: String(negotiation._id),
        summary: `Negotiation workspace started for "${proposal.projectId.title}".`,
      }),
      NegotiationMessage.create({
        negotiationId: negotiation._id,
        senderId: 'system',
        senderRole: 'SYSTEM',
        senderName: 'BriefReady',
        message: `Negotiation started. Initial proposal budget: $${Number(proposal.proposedBudget).toLocaleString()} (${proposal.estimatedDuration}).`,
        messageType: 'EVENT',
      }),
    ]);

    return sendSuccess(res, { negotiation }, 'Negotiation started', 201);
  } catch (err) {
    if (err.code === 11000) {
      return sendError(res, 'A negotiation already exists for this proposal.', 409);
    }
    console.error('[negotiations] createNegotiation error:', err.message);
    return sendError(res, 'Failed to start negotiation', 500);
  }
}

/**
 * GET /api/negotiations/freelancer/:freelancerId
 */
export async function getFreelancerNegotiations(req, res) {
  try {
    const freelancer = await resolveFreelancer(req.params.freelancerId);
    if (!freelancer) {
      return sendSuccess(res, { negotiations: [], hasProfile: false }, 'No freelancer profile found');
    }

    const negotiations = await Negotiation.find({ freelancerId: freelancer._id })
      .populate('projectId', 'title category budget duration clientInformation requiredSkills')
      .populate('proposalId', 'proposedBudget estimatedDuration status submittedAt')
      .sort({ updatedAt: -1 })
      .lean();

    return sendSuccess(
      res,
      { negotiations, hasProfile: true, freelancerId: freelancer._id },
      'Negotiations retrieved successfully'
    );
  } catch (err) {
    console.error('[negotiations] getFreelancerNegotiations error:', err.message);
    return sendError(res, 'Failed to retrieve negotiations', 500);
  }
}

/**
 * GET /api/negotiations/:negotiationId
 * Returns negotiation, populated project & proposal, offers, events, and active agreement.
 */
export async function getNegotiationById(req, res) {
  try {
    const { negotiationId } = req.params;
    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const negotiation = await Negotiation.findById(negotiationId)
      .populate(
        'projectId',
        'title description category budget duration requiredSkills deliverables experienceLevel clientInformation'
      )
      .populate(
        'proposalId',
        'coverLetter proposedBudget estimatedDuration proposedApproach status submittedAt latestClientResponse'
      )
      .populate('freelancerId', 'personalInfo professionalDetails')
      .lean();

    if (!negotiation) {
      return sendError(res, 'Negotiation not found', 404);
    }

    const [offers, events, agreements] = await Promise.all([
      NegotiationOffer.find({ negotiationId }).sort({ revisionNumber: 1 }).lean(),
      NegotiationEvent.find({ negotiationId }).sort({ createdAt: 1 }).lean(),
      Agreement.find({ negotiationId }).sort({ revision: -1 }).lean(),
    ]);

    const activeAgreement =
      agreements.find((a) => String(a._id) === String(negotiation.activeAgreementId)) ||
      agreements[0] ||
      null;

    return sendSuccess(
      res,
      {
        negotiation,
        offers,
        events,
        agreements,
        activeAgreement,
      },
      'Negotiation retrieved successfully'
    );
  } catch (err) {
    console.error('[negotiations] getNegotiationById error:', err.message);
    return sendError(res, 'Failed to retrieve negotiation', 500);
  }
}

/**
 * GET /api/negotiations/:negotiationId/messages
 */
export async function getMessages(req, res) {
  try {
    const { negotiationId } = req.params;
    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const messages = await NegotiationMessage.find({ negotiationId })
      .sort({ createdAt: 1 })
      .lean();

    return sendSuccess(res, { messages }, 'Messages retrieved');
  } catch (err) {
    console.error('[negotiations] getMessages error:', err.message);
    return sendError(res, 'Failed to retrieve messages', 500);
  }
}

/**
 * POST /api/negotiations/:negotiationId/messages
 */
export async function sendMessage(req, res) {
  try {
    const { negotiationId } = req.params;
    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const text = String(req.body?.message ?? '').trim();
    if (!text) {
      return sendError(res, 'Message cannot be empty', 400);
    }

    const negotiation = await Negotiation.findById(negotiationId);
    if (!negotiation) {
      return sendError(res, 'Negotiation not found', 404);
    }

    if (negotiation.status === 'CLOSED' || negotiation.status === 'CANCELLED') {
      return sendError(
        res,
        `Cannot send messages in a ${negotiation.status.toLowerCase()} negotiation.`,
        400
      );
    }

    const actor = getActor(req, negotiation.freelancerId);

    const msg = await NegotiationMessage.create({
      negotiationId: negotiation._id,
      senderId: actor.id,
      senderRole: actor.role,
      senderName: actor.name,
      message: text,
      messageType: 'TEXT',
    });

    await NegotiationEvent.create({
      negotiationId: negotiation._id,
      eventType: 'MESSAGE_SENT',
      actorRole: actor.role,
      actorId: actor.id,
      relatedEntityType: 'MESSAGE',
      relatedEntityId: String(msg._id),
      summary: `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} sent a message.`,
    });

    return sendSuccess(res, { message: msg }, 'Message sent', 201);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return sendError(res, err.message, 400);
    }
    console.error('[negotiations] sendMessage error:', err.message);
    return sendError(res, 'Failed to send message', 500);
  }
}

/**
 * POST /api/negotiations/:negotiationId/offers
 * Creates an immutable new revision for a BUDGET or DEADLINE offer.
 */
export async function createOffer(req, res) {
  try {
    const { negotiationId } = req.params;
    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const { offerType, proposedValue, currency = 'USD', reason } = req.body || {};

    if (!['BUDGET', 'DEADLINE'].includes(offerType)) {
      return sendError(res, 'offerType must be BUDGET or DEADLINE', 400);
    }

    const trimmedReason = String(reason ?? '').trim();
    if (!trimmedReason) {
      return sendError(res, 'A reason for the offer is required', 400);
    }

    const negotiation = await Negotiation.findById(negotiationId).populate('proposalId');
    if (!negotiation) {
      return sendError(res, 'Negotiation not found', 404);
    }

    if (isNegotiationTerminal(negotiation.status)) {
      return sendError(
        res,
        `Cannot create offers when negotiation status is "${negotiation.status}".`,
        400
      );
    }

    let normalizedValue = proposedValue;
    let previousValue = null;

    const latestSameType = await NegotiationOffer.findOne({
      negotiationId: negotiation._id,
      offerType,
    })
      .sort({ revisionNumber: -1 })
      .lean();

    if (offerType === 'BUDGET') {
      const amount = Number(proposedValue);
      if (!Number.isFinite(amount) || amount <= 0) {
        return sendError(res, 'Proposed budget must be a positive number', 400);
      }
      normalizedValue = amount;
      previousValue = latestSameType
        ? latestSameType.proposedValue
        : negotiation.proposalId?.proposedBudget ?? null;
    } else {
      const date = new Date(proposedValue);
      if (Number.isNaN(date.getTime())) {
        return sendError(res, 'Proposed deadline must be a valid date', 400);
      }
      normalizedValue = date.toISOString();
      previousValue = latestSameType ? latestSameType.proposedValue : null;
    }

    const actor = getActor(req, negotiation.freelancerId);
    const nextRevision = negotiation.currentRevision + 1;

    // Supersede any previously PENDING offer of the same type without deleting/overwriting its value
    await NegotiationOffer.updateMany(
      {
        negotiationId: negotiation._id,
        offerType,
        status: 'PENDING',
      },
      { $set: { status: 'SUPERSEDED' } }
    );

    const offer = await NegotiationOffer.create({
      negotiationId: negotiation._id,
      offerType,
      previousValue,
      proposedValue: normalizedValue,
      currency: offerType === 'BUDGET' ? String(currency).trim() || 'USD' : '',
      reason: trimmedReason,
      proposedBy: actor.role,
      proposedById: actor.id,
      status: 'PENDING',
      revisionNumber: nextRevision,
    });

    const targetStatus = actor.role === 'CLIENT' ? 'AWAITING_FREELANCER' : 'AWAITING_CLIENT';
    if (!canTransitionNegotiation(negotiation.status, targetStatus)) {
      return sendError(
        res,
        `Invalid transition from ${negotiation.status} to ${targetStatus}`,
        400
      );
    }

    negotiation.currentRevision = nextRevision;
    negotiation.status = targetStatus;
    await negotiation.save();

    const displayNew =
      offerType === 'BUDGET'
        ? `$${Number(normalizedValue).toLocaleString()} ${offer.currency}`
        : new Date(normalizedValue).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });

    await Promise.all([
      NegotiationEvent.create({
        negotiationId: negotiation._id,
        eventType: 'OFFER_CREATED',
        actorRole: actor.role,
        actorId: actor.id,
        previousValue,
        newValue: normalizedValue,
        revisionNumber: nextRevision,
        relatedEntityType: 'OFFER',
        relatedEntityId: String(offer._id),
        summary: `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} proposed ${offerType.toLowerCase()} revision #${nextRevision}: ${displayNew}.`,
      }),
      NegotiationMessage.create({
        negotiationId: negotiation._id,
        senderId: 'system',
        senderRole: 'SYSTEM',
        senderName: 'BriefReady',
        message: `${offerType === 'BUDGET' ? 'Budget' : 'Deadline'} offer rev #${nextRevision}: ${displayNew} — ${trimmedReason}`,
        messageType: 'OFFER_UPDATE',
      }),
    ]);

    return sendSuccess(res, { offer, negotiation }, 'Offer submitted', 201);
  } catch (err) {
    console.error('[negotiations] createOffer error:', err.message);
    return sendError(res, 'Failed to submit offer', 500);
  }
}

/**
 * PATCH /api/negotiations/:negotiationId/offers/:offerId/respond
 * Body: { action: 'ACCEPT' | 'REJECT' }
 * Prevents a party from approving/rejecting their own offer.
 */
export async function respondToOffer(req, res) {
  try {
    const { negotiationId, offerId } = req.params;
    const action = String(req.body?.action ?? '').toUpperCase();

    if (!mongoose.isValidObjectId(negotiationId) || !mongoose.isValidObjectId(offerId)) {
      return sendError(res, 'Invalid negotiation or offer ID', 400);
    }

    if (!['ACCEPT', 'REJECT'].includes(action)) {
      return sendError(res, 'action must be ACCEPT or REJECT', 400);
    }

    const [negotiation, offer] = await Promise.all([
      Negotiation.findById(negotiationId),
      NegotiationOffer.findOne({ _id: offerId, negotiationId }),
    ]);

    if (!negotiation || !offer) {
      return sendError(res, 'Negotiation or offer not found', 404);
    }

    if (isNegotiationTerminal(negotiation.status)) {
      return sendError(
        res,
        `Cannot respond to offers when negotiation status is "${negotiation.status}".`,
        400
      );
    }

    if (offer.status !== 'PENDING') {
      return sendError(res, `Offer is already ${offer.status.toLowerCase()}.`, 400);
    }

    const actor = getActor(req, negotiation.freelancerId);

    // Crucial integrity rule: cannot accept/reject your own offer
    if (offer.proposedBy === actor.role) {
      return sendError(
        res,
        'You cannot accept or reject an offer that you submitted yourself.',
        403
      );
    }

    offer.status = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
    offer.respondedBy = actor.id;
    offer.respondedByRole = actor.role;
    offer.respondedAt = new Date();
    await offer.save();

    if (action === 'ACCEPT') {
      if (offer.offerType === 'BUDGET') {
        negotiation.agreedBudget = {
          amount: Number(offer.proposedValue),
          currency: offer.currency || 'USD',
        };
      } else {
        negotiation.agreedDeadline = new Date(offer.proposedValue);
      }
    }

    if (canTransitionNegotiation(negotiation.status, 'ACTIVE')) {
      negotiation.status = 'ACTIVE';
    }
    await negotiation.save();

    const eventType = action === 'ACCEPT' ? 'OFFER_ACCEPTED' : 'OFFER_REJECTED';
    await Promise.all([
      NegotiationEvent.create({
        negotiationId: negotiation._id,
        eventType,
        actorRole: actor.role,
        actorId: actor.id,
        previousValue: offer.previousValue,
        newValue: offer.proposedValue,
        revisionNumber: offer.revisionNumber,
        relatedEntityType: 'OFFER',
        relatedEntityId: String(offer._id),
        summary: `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} ${action === 'ACCEPT' ? 'accepted' : 'rejected'} ${offer.offerType.toLowerCase()} offer rev #${offer.revisionNumber}.`,
      }),
      NegotiationMessage.create({
        negotiationId: negotiation._id,
        senderId: 'system',
        senderRole: 'SYSTEM',
        senderName: 'BriefReady',
        message: `${offer.offerType === 'BUDGET' ? 'Budget' : 'Deadline'} offer rev #${offer.revisionNumber} was ${action === 'ACCEPT' ? 'accepted' : 'rejected'} by ${actor.role.toLowerCase()}.`,
        messageType: 'OFFER_UPDATE',
      }),
    ]);

    return sendSuccess(res, { offer, negotiation }, `Offer ${offer.status.toLowerCase()}`);
  } catch (err) {
    console.error('[negotiations] respondToOffer error:', err.message);
    return sendError(res, 'Failed to respond to offer', 500);
  }
}

/**
 * PATCH /api/negotiations/:negotiationId/status
 * Enforces explicit lifecycle transition validation.
 */
export async function updateNegotiationStatus(req, res) {
  try {
    const { negotiationId } = req.params;
    const { status: nextStatus } = req.body || {};

    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const negotiation = await Negotiation.findById(negotiationId);
    if (!negotiation) {
      return sendError(res, 'Negotiation not found', 404);
    }

    if (!canTransitionNegotiation(negotiation.status, nextStatus)) {
      return sendError(
        res,
        `Invalid status transition from "${negotiation.status}" to "${nextStatus}".`,
        400
      );
    }

    const prevStatus = negotiation.status;
    negotiation.status = nextStatus;
    await negotiation.save();

    const actor = getActor(req, negotiation.freelancerId);
    await NegotiationEvent.create({
      negotiationId: negotiation._id,
      eventType: 'STATUS_CHANGED',
      actorRole: actor.role,
      actorId: actor.id,
      previousValue: prevStatus,
      newValue: nextStatus,
      relatedEntityType: 'NEGOTIATION',
      relatedEntityId: String(negotiation._id),
      summary: `Negotiation status changed from ${prevStatus} to ${nextStatus}.`,
    });

    return sendSuccess(res, { negotiation }, 'Status updated');
  } catch (err) {
    console.error('[negotiations] updateNegotiationStatus error:', err.message);
    return sendError(res, 'Failed to update negotiation status', 500);
  }
}
