import mongoose from 'mongoose';
import Agreement from '../models/Agreement.js';
import Negotiation from '../models/Negotiation.js';
import NegotiationEvent from '../models/NegotiationEvent.js';
import NegotiationMessage from '../models/NegotiationMessage.js';
import Proposal from '../models/Proposal.js';
import { isAgreementLocked } from '../utils/negotiationLifecycle.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

function getActor(req, fallbackId = 'dev-freelancer') {
  const role = req.user?.role?.toUpperCase() === 'CLIENT' ? 'CLIENT' : 'FREELANCER';
  const id = String(req.user?.id || fallbackId);
  return { role, id };
}

/**
 * POST /api/negotiations/:negotiationId/agreements
 * Prepares a new Agreement revision.
 *
 * If an earlier PENDING_APPROVAL agreement exists:
 *   - It is marked SUPERSEDED.
 *   - A new revision is created with BOTH freelancerApproval and clientApproval reset to PENDING.
 * If an agreement is already AGREED (both parties approved), it is immutable and returns 409.
 */
export async function createOrReviseAgreement(req, res) {
  try {
    const { negotiationId } = req.params;
    if (!mongoose.isValidObjectId(negotiationId)) {
      return sendError(res, 'Invalid negotiation ID', 400);
    }

    const negotiation = await Negotiation.findById(negotiationId).populate('projectId proposalId');
    if (!negotiation) {
      return sendError(res, 'Negotiation not found', 404);
    }

    if (isAgreementLocked(negotiation)) {
      return sendError(
        res,
        'The final agreement has already been approved by both parties and cannot be modified.',
        409
      );
    }

    const {
      finalBudget,
      currency = 'USD',
      finalDeadline,
      projectDescription,
      agreedDeliverables,
      finalScope,
      additionalTerms,
    } = req.body || {};

    const budgetNum = Number(finalBudget);
    if (!Number.isFinite(budgetNum) || budgetNum <= 0) {
      return sendError(res, 'A valid final agreed budget greater than 0 is required.', 400);
    }

    const deadlineDate = new Date(finalDeadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      return sendError(res, 'A valid final deadline date is required.', 400);
    }

    const latestAgreement = await Agreement.findOne({ negotiationId }).sort({ revision: -1 });
    if (latestAgreement?.status === 'AGREED') {
      return sendError(res, 'An approved final agreement already exists and is immutable.', 409);
    }

    const nextRevision = latestAgreement ? latestAgreement.revision + 1 : 1;

    // Supersede any prior pending agreement — invalidates any previous single-party approval
    if (latestAgreement && latestAgreement.status === 'PENDING_APPROVAL') {
      latestAgreement.status = 'SUPERSEDED';
      await latestAgreement.save();
    }

    const deliverables = Array.isArray(agreedDeliverables)
      ? agreedDeliverables.map((d) => String(d).trim()).filter(Boolean)
      : String(agreedDeliverables ?? '')
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean);

    const agreement = await Agreement.create({
      negotiationId: negotiation._id,
      projectId: negotiation.projectId._id,
      proposalId: negotiation.proposalId._id,
      freelancerId: negotiation.freelancerId,
      clientId: negotiation.clientId,
      revision: nextRevision,
      finalBudget: budgetNum,
      currency: String(currency).trim() || 'USD',
      finalDeadline: deadlineDate,
      projectDescription:
        String(projectDescription ?? negotiation.projectId.description ?? '').trim(),
      agreedDeliverables:
        deliverables.length > 0 ? deliverables : negotiation.projectId.deliverables || [],
      finalScope: String(finalScope ?? '').trim(),
      additionalTerms: String(additionalTerms ?? '').trim(),
      // Both approvals ALWAYS start PENDING on every new revision
      freelancerApproval: { status: 'PENDING', approvedAt: null, approvedBy: null, revision: null },
      clientApproval: { status: 'PENDING', approvedAt: null, approvedBy: null, revision: null },
      status: 'PENDING_APPROVAL',
    });

    negotiation.activeAgreementId = agreement._id;
    negotiation.status = 'AGREEMENT_PENDING';
    await negotiation.save();

    const actor = getActor(req, negotiation.freelancerId);
    const isRevision = nextRevision > 1;

    await Promise.all([
      NegotiationEvent.create({
        negotiationId: negotiation._id,
        eventType: isRevision ? 'AGREEMENT_REVISED' : 'AGREEMENT_CREATED',
        actorRole: actor.role,
        actorId: actor.id,
        previousValue: latestAgreement ? `rev #${latestAgreement.revision}` : null,
        newValue: `rev #${nextRevision} ($${budgetNum.toLocaleString()})`,
        revisionNumber: nextRevision,
        relatedEntityType: 'AGREEMENT',
        relatedEntityId: String(agreement._id),
        summary: isRevision
          ? `Agreement revised to rev #${nextRevision}. Prior approvals were invalidated; both parties must re-approve.`
          : `Final agreement draft rev #${nextRevision} created and awaiting both-party approval.`,
      }),
      NegotiationMessage.create({
        negotiationId: negotiation._id,
        senderId: 'system',
        senderRole: 'SYSTEM',
        senderName: 'BriefReady',
        message: isRevision
          ? `Agreement updated to revision #${nextRevision}. Previous approvals reset — both parties must approve this revision.`
          : `Final agreement revision #${nextRevision} prepared ($${budgetNum.toLocaleString()} ${agreement.currency}, due ${deadlineDate.toLocaleDateString('en-US')}).`,
        messageType: 'AGREEMENT_UPDATE',
      }),
    ]);

    return sendSuccess(
      res,
      { agreement, negotiation },
      isRevision ? 'Agreement revision created; approvals reset' : 'Agreement draft created',
      201
    );
  } catch (err) {
    console.error('[agreements] createOrReviseAgreement error:', err.message);
    return sendError(res, 'Failed to create agreement', 500);
  }
}

/**
 * GET /api/agreements/:agreementId
 */
export async function getAgreementById(req, res) {
  try {
    const { agreementId } = req.params;
    if (!mongoose.isValidObjectId(agreementId)) {
      return sendError(res, 'Invalid agreement ID', 400);
    }

    const agreement = await Agreement.findById(agreementId)
      .populate('projectId', 'title category clientInformation')
      .populate('freelancerId', 'personalInfo professionalDetails')
      .lean();

    if (!agreement) {
      return sendError(res, 'Agreement not found', 404);
    }

    return sendSuccess(res, { agreement }, 'Agreement retrieved');
  } catch (err) {
    console.error('[agreements] getAgreementById error:', err.message);
    return sendError(res, 'Failed to retrieve agreement', 500);
  }
}

/**
 * PATCH /api/agreements/:agreementId/approve
 * Approves ONLY the authenticated actor's side (FREELANCER in standalone mode).
 * Agreement becomes AGREED only when BOTH parties approve the SAME revision.
 */
export async function approveAgreement(req, res) {
  try {
    const { agreementId } = req.params;
    if (!mongoose.isValidObjectId(agreementId)) {
      return sendError(res, 'Invalid agreement ID', 400);
    }

    const agreement = await Agreement.findById(agreementId);
    if (!agreement) {
      return sendError(res, 'Agreement not found', 404);
    }

    if (agreement.status === 'SUPERSEDED' || agreement.status === 'CANCELLED') {
      return sendError(
        res,
        `Cannot approve an agreement with status "${agreement.status}".`,
        400
      );
    }

    if (agreement.status === 'AGREED') {
      return sendError(res, 'Agreement is already finalized by both parties.', 409);
    }

    const actor = getActor(req, agreement.freelancerId);
    const approvalField = actor.role === 'CLIENT' ? 'clientApproval' : 'freelancerApproval';

    if (
      agreement[approvalField]?.status === 'APPROVED' &&
      agreement[approvalField]?.revision === agreement.revision
    ) {
      return sendSuccess(
        res,
        { agreement },
        `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} has already approved revision #${agreement.revision}.`
      );
    }

    agreement[approvalField] = {
      status: 'APPROVED',
      approvedAt: new Date(),
      approvedBy: actor.id,
      revision: agreement.revision,
    };

    const freelancerApproved =
      agreement.freelancerApproval?.status === 'APPROVED' &&
      agreement.freelancerApproval?.revision === agreement.revision;
    const clientApproved =
      agreement.clientApproval?.status === 'APPROVED' &&
      agreement.clientApproval?.revision === agreement.revision;

    const negotiation = await Negotiation.findById(agreement.negotiationId);

    if (freelancerApproved && clientApproved) {
      agreement.status = 'AGREED';
      agreement.finalizedAt = new Date();
      await agreement.save();

      if (negotiation) {
        negotiation.status = 'AGREED';
        negotiation.agreedBudget = {
          amount: agreement.finalBudget,
          currency: agreement.currency,
        };
        negotiation.agreedDeadline = agreement.finalDeadline;
        await negotiation.save();
      }

      await Proposal.findByIdAndUpdate(agreement.proposalId, { status: 'ACCEPTED' });

      await Promise.all([
        NegotiationEvent.create({
          negotiationId: agreement.negotiationId,
          eventType: 'AGREEMENT_FINALIZED',
          actorRole: 'SYSTEM',
          actorId: 'system',
          newValue: `AGREED (rev #${agreement.revision})`,
          revisionNumber: agreement.revision,
          relatedEntityType: 'AGREEMENT',
          relatedEntityId: String(agreement._id),
          summary: `Both parties approved agreement revision #${agreement.revision}. Terms are now locked and ready for project execution.`,
        }),
        NegotiationMessage.create({
          negotiationId: agreement.negotiationId,
          senderId: 'system',
          senderRole: 'SYSTEM',
          senderName: 'BriefReady',
          message: `Final agreement rev #${agreement.revision} is AGREED by both parties. Project is ready for execution.`,
          messageType: 'AGREEMENT_UPDATE',
        }),
      ]);
    } else {
      await agreement.save();

      await Promise.all([
        NegotiationEvent.create({
          negotiationId: agreement.negotiationId,
          eventType: 'AGREEMENT_APPROVED',
          actorRole: actor.role,
          actorId: actor.id,
          newValue: `${actor.role} APPROVED (rev #${agreement.revision})`,
          revisionNumber: agreement.revision,
          relatedEntityType: 'AGREEMENT',
          relatedEntityId: String(agreement._id),
          summary: `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} approved agreement revision #${agreement.revision}. Awaiting the other party.`,
        }),
        NegotiationMessage.create({
          negotiationId: agreement.negotiationId,
          senderId: 'system',
          senderRole: 'SYSTEM',
          senderName: 'BriefReady',
          message: `${actor.role === 'CLIENT' ? 'Client' : 'Freelancer'} approved agreement rev #${agreement.revision}. Waiting for the other party to approve.`,
          messageType: 'AGREEMENT_UPDATE',
        }),
      ]);
    }

    return sendSuccess(
      res,
      { agreement, negotiation },
      agreement.status === 'AGREED'
        ? 'Final agreement approved by both parties'
        : 'Your approval has been recorded; awaiting the other party'
    );
  } catch (err) {
    console.error('[agreements] approveAgreement error:', err.message);
    return sendError(res, 'Failed to approve agreement', 500);
  }
}
