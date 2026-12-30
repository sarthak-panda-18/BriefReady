import dns from 'node:dns';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

const dnsServers = dns.getServers();
if (dnsServers.length === 0 || dnsServers.every((s) => s === '127.0.0.1' || s === '::1')) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { User } from '../models/User.js';
import FreelancerProfile from '../freelancer/models/Freelancer.js';
import DiscoveryProject from '../freelancer/models/Project.js';
import Proposal from '../freelancer/models/Proposal.js';
import Negotiation from '../freelancer/models/Negotiation.js';
import NegotiationMessage from '../freelancer/models/NegotiationMessage.js';
import NegotiationOffer from '../freelancer/models/NegotiationOffer.js';
import NegotiationEvent from '../freelancer/models/NegotiationEvent.js';
import Agreement from '../freelancer/models/Agreement.js';
import ProjectWorkspace from '../freelancer/models/ProjectWorkspace.js';
import Task from '../freelancer/models/Task.js';
import Milestone from '../freelancer/models/Milestone.js';
import Review from '../freelancer/models/Review.js';
import Notification from '../freelancer/models/Notification.js';

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const clients = await User.find({ role: 'client', email: /^client\d+@gmail\.com$/ }).sort({ email: 1 });
  const freeUsers = await User.find({ role: 'freelancer', email: /^free\d+@gmail\.com$/ }).sort({ email: 1 });
  const freeProfiles = await FreelancerProfile.find({ userId: { $in: freeUsers.map((u) => u._id) } });
  const profileByUserId = new Map(freeProfiles.map((p) => [String(p.userId), p]));
  const discoveryProjects = await DiscoveryProject.find({}).sort({ createdAt: 1 });

  if (!clients.length || !freeUsers.length || !discoveryProjects.length) {
    throw new Error(`Missing prerequisite records: clients=${clients.length}, freelancers=${freeUsers.length}, discoveryProjects=${discoveryProjects.length}`);
  }

  // Sort numerically (free1..free10, client1..client10)
  const getNum = (email) => Number((email.match(/\d+/) || [0])[0]);
  clients.sort((a, b) => getNum(a.email) - getNum(b.email));
  freeUsers.sort((a, b) => getNum(a.email) - getNum(b.email));

  // Clear previously seeded Freelancer Hub transactions for these 10 freelancers to keep script idempotent
  const fpIds = freeProfiles.map((p) => p._id);
  const oldWs = await ProjectWorkspace.find({ freelancerId: { $in: fpIds } }).select('_id');
  const oldWsIds = oldWs.map((w) => w._id);
  const oldNeg = await Negotiation.find({ freelancerId: { $in: fpIds } }).select('_id');
  const oldNegIds = oldNeg.map((n) => n._id);

  await Promise.all([
    Task.deleteMany({ workspaceId: { $in: oldWsIds } }),
    Milestone.deleteMany({ workspaceId: { $in: oldWsIds } }),
    Review.deleteMany({ workspaceId: { $in: oldWsIds } }),
    ProjectWorkspace.deleteMany({ _id: { $in: oldWsIds } }),
    Agreement.deleteMany({ freelancerId: { $in: fpIds } }),
    NegotiationMessage.deleteMany({ negotiationId: { $in: oldNegIds } }),
    NegotiationOffer.deleteMany({ negotiationId: { $in: oldNegIds } }),
    NegotiationEvent.deleteMany({ negotiationId: { $in: oldNegIds } }),
    Negotiation.deleteMany({ _id: { $in: oldNegIds } }),
    Proposal.deleteMany({ freelancerId: { $in: fpIds } }),
    Notification.deleteMany({ recipientId: { $in: [...fpIds.map(String), ...clients.map((c) => String(c._id))] } }),
  ]);

  let stats = {
    proposals: 0,
    negotiations: 0,
    agreements: 0,
    workspaces: 0,
    tasks: 0,
    milestones: 0,
    reviews: 0,
    notifications: 0,
  };

  for (let i = 0; i < freeUsers.length; i++) {
    const fUser = freeUsers[i];
    const fp = profileByUserId.get(String(fUser._id));
    if (!fp) continue;

    const client = clients[i % clients.length];
    const primaryProject = discoveryProjects[i % discoveryProjects.length];
    const secondaryProject = discoveryProjects[(i + 3) % discoveryProjects.length];
    const baseBudget = Math.round(((primaryProject.budget?.min || 1200) + (primaryProject.budget?.max || 2200)) / 2);
    const currency = primaryProject.budget?.currency || 'USD';
    const isCompleted = i % 3 === 2;
    const deadline = daysFromNow(isCompleted ? -2 : 18 + i * 2);

    // 1. Accepted Primary Proposal
    const primaryProposal = await Proposal.create({
      projectId: primaryProject._id,
      freelancerId: fp._id,
      coverLetter: `Hi ${client.name}, I reviewed "${primaryProject.title}" thoroughly and can deliver every requirement cleanly within your approved scope and timeline.`,
      proposedBudget: baseBudget,
      estimatedDuration: '3 weeks',
      proposedApproach: 'Kickoff with architecture review, iterative milestone delivery with staging demos, and final QA handover.',
      status: 'ACCEPTED',
      latestClientResponse: 'Scope looks clear — let us move forward with the agreement!',
    });
    stats.proposals++;

    // 2. Secondary Open/Negotiating Proposal (on another project if distinct)
    if (String(secondaryProject._id) !== String(primaryProject._id)) {
      await Proposal.create({
        projectId: secondaryProject._id,
        freelancerId: fp._id,
        coverLetter: `Hi team, interested in helping with "${secondaryProject.title}". Happy to clarify open brief slots before locking Scope v1.`,
        proposedBudget: Math.round(((secondaryProject.budget?.min || 900) + (secondaryProject.budget?.max || 1800)) / 2),
        estimatedDuration: '2 weeks',
        proposedApproach: 'Start with wireframes/spec validation, build core deliverables, and polish edge cases before sign-off.',
        status: i % 2 === 0 ? 'NEGOTIATING' : 'PENDING',
      });
      stats.proposals++;
    }

    // 3. Negotiation + Messages + Offer + Events
    const negotiation = await Negotiation.create({
      proposalId: primaryProposal._id,
      projectId: primaryProject._id,
      freelancerId: fp._id,
      clientId: String(client._id),
      status: 'AGREED',
      currentRevision: 1,
      agreedBudget: { amount: baseBudget, currency },
      agreedDeadline: deadline,
    });
    stats.negotiations++;

    await NegotiationMessage.insertMany([
      {
        negotiationId: negotiation._id,
        senderId: String(client._id),
        senderRole: 'CLIENT',
        senderName: client.name,
        message: `Thanks for the proposal on "${primaryProject.title}", ${fUser.name}! Ready to confirm deliverables and lock budget at ${baseBudget.toLocaleString()} ${currency}.`,
        messageType: 'TEXT',
      },
      {
        negotiationId: negotiation._id,
        senderId: String(fp._id),
        senderRole: 'FREELANCER',
        senderName: fUser.name,
        message: `Sounds great, ${client.name}. All deliverables fit within the approved scope and I can start Milestone 1 immediately.`,
        messageType: 'TEXT',
      },
      {
        negotiationId: negotiation._id,
        senderId: 'system',
        senderRole: 'SYSTEM',
        senderName: 'BriefReady',
        message: `Both parties approved Agreement Rev 1 (${baseBudget.toLocaleString()} ${currency}). Project workspace created.`,
        messageType: 'AGREEMENT_UPDATE',
      },
    ]);

    await NegotiationOffer.create({
      negotiationId: negotiation._id,
      offerType: 'BUDGET',
      proposedBy: 'FREELANCER',
      proposedById: String(fp._id),
      previousValue: baseBudget,
      proposedValue: baseBudget,
      currency,
      reason: 'Final agreed Scope v1 budget.',
      status: 'ACCEPTED',
      respondedBy: String(client._id),
      respondedByRole: 'CLIENT',
      respondedAt: new Date(),
      revisionNumber: 1,
    });

    await NegotiationEvent.insertMany([
      {
        negotiationId: negotiation._id,
        eventType: 'OFFER_ACCEPTED',
        actorRole: 'CLIENT',
        actorId: String(client._id),
        summary: `Accepted budget offer of ${baseBudget.toLocaleString()} ${currency}`,
      },
      {
        negotiationId: negotiation._id,
        eventType: 'AGREEMENT_FINALIZED',
        actorRole: 'SYSTEM',
        actorId: 'system',
        summary: 'Dual-approved Agreement Rev 1 finalized',
      },
    ]);

    // 4. Dual-Approved Agreement
    const deliverables = (primaryProject.deliverables?.length ? primaryProject.deliverables : [
      'Discovery & Architecture Spec',
      'Core Feature Implementation',
      'Testing, Polish & Handover',
    ]).slice(0, 5);

    const agreement = await Agreement.create({
      negotiationId: negotiation._id,
      projectId: primaryProject._id,
      proposalId: primaryProposal._id,
      freelancerId: fp._id,
      clientId: String(client._id),
      revision: 1,
      finalBudget: baseBudget,
      currency,
      finalDeadline: deadline,
      projectDescription: primaryProject.description,
      agreedDeliverables: deliverables,
      finalScope: `Deliver "${primaryProject.title}" per verified BriefReady scope with ${deliverables.length} agreed deliverables.`,
      additionalTerms: 'Both parties must approve any scope or budget revisions.',
      freelancerApproval: { status: 'APPROVED', approvedAt: new Date(), approvedBy: String(fp._id), revision: 1 },
      clientApproval: { status: 'APPROVED', approvedAt: new Date(), approvedBy: String(client._id), revision: 1 },
      status: 'AGREED',
      finalizedAt: new Date(),
    });
    stats.agreements++;

    negotiation.activeAgreementId = agreement._id;
    await negotiation.save();

    // 5. Project Workspace (unlocks all AI Assistant workspace tools!)
    const workspace = await ProjectWorkspace.create({
      projectId: primaryProject._id,
      agreementId: agreement._id,
      freelancerId: fp._id,
      clientId: String(client._id),
      status: isCompleted ? 'COMPLETED' : 'ACTIVE',
      startDate: daysFromNow(-12),
      deadline,
    });
    stats.workspaces++;

    // 6. 4 Kanban Tasks per Workspace
    const taskDocs = await Task.insertMany([
      {
        workspaceId: workspace._id,
        title: 'Finalize technical architecture & brief checklist',
        description: 'Confirm all 9 brief slots and lock acceptance criteria before implementation.',
        status: 'COMPLETED',
        priority: 'HIGH',
        deadline: daysFromNow(-7),
        completedAt: daysFromNow(-8),
      },
      {
        workspaceId: workspace._id,
        title: 'Build core UI layout & primary flow',
        description: 'Implement responsive screens and primary user workflow matching Scope v1.',
        status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
        priority: 'HIGH',
        deadline: daysFromNow(isCompleted ? -3 : 5),
        completedAt: isCompleted ? daysFromNow(-3) : null,
      },
      {
        workspaceId: workspace._id,
        title: 'API integration & edge-case validation',
        description: 'Wire live backend endpoints, loading states, and error handling.',
        status: isCompleted ? 'COMPLETED' : 'IN_REVIEW',
        priority: 'MEDIUM',
        deadline: daysFromNow(isCompleted ? -1 : -1), // 1 overdue/due item for realistic AI risk analysis
        completedAt: isCompleted ? daysFromNow(-1) : null,
      },
      {
        workspaceId: workspace._id,
        title: 'Final QA audit & client handover docs',
        description: 'Run full QA pass, responsive check, and deploy staging link for client sign-off.',
        status: isCompleted ? 'COMPLETED' : 'TODO',
        priority: 'LOW',
        deadline: deadline,
        completedAt: isCompleted ? new Date() : null,
      },
    ]);
    stats.tasks += taskDocs.length;

    // 7. 3 Milestones per Workspace
    const msDocs = await Milestone.insertMany([
      {
        workspaceId: workspace._id,
        title: 'M1 · Discovery & Wireframes',
        description: 'Validated brief requirements and project structure approved.',
        targetDate: daysFromNow(-6),
        deliverables: [deliverables[0] || 'Architecture Spec'],
        status: 'COMPLETED',
        completedAt: daysFromNow(-6),
      },
      {
        workspaceId: workspace._id,
        title: 'M2 · Core Implementation',
        description: 'Primary features built and pushed to staging environment.',
        targetDate: daysFromNow(isCompleted ? -2 : 8),
        deliverables: [deliverables[1] || 'Core Build'],
        status: isCompleted ? 'COMPLETED' : 'IN_PROGRESS',
        completedAt: isCompleted ? daysFromNow(-2) : null,
      },
      {
        workspaceId: workspace._id,
        title: 'M3 · QA & Final Delivery',
        description: 'All deliverables reviewed, tested, and signed off.',
        targetDate: deadline,
        deliverables: [deliverables[2] || 'Production Handover'],
        status: isCompleted ? 'COMPLETED' : 'PENDING',
        completedAt: isCompleted ? new Date() : null,
      },
    ]);
    stats.milestones += msDocs.length;

    // 8. Dual Reviews for completed workspaces
    if (isCompleted) {
      await Review.insertMany([
        {
          projectId: primaryProject._id,
          agreementId: agreement._id,
          workspaceId: workspace._id,
          reviewerId: String(client._id),
          revieweeId: String(fp._id),
          reviewerRole: 'CLIENT',
          reviewType: 'CLIENT_TO_FREELANCER',
          categoryRatings: { workQuality: 5, communication: 5, timeliness: 5, professionalism: 5, technicalSkills: 5 },
          overallRating: 5,
          comment: `${fUser.name} delivered "${primaryProject.title}" right on time with great communication and clean scope discipline.`,
          experienceFeedback: 'Would gladly hire again on BriefReady.',
        },
        {
          projectId: primaryProject._id,
          agreementId: agreement._id,
          workspaceId: workspace._id,
          reviewerId: String(fp._id),
          revieweeId: String(client._id),
          reviewerRole: 'FREELANCER',
          reviewType: 'FREELANCER_TO_CLIENT',
          categoryRatings: { projectClarity: 5, communication: 5, feedbackQuality: 5, professionalism: 5, paymentReliability: 5 },
          overallRating: 5,
          comment: `${client.name} shared a crisp BriefReady scope, responded quickly to questions, and approved milestones promptly.`,
          experienceFeedback: 'Smooth collaboration from start to finish.',
        },
      ]);
      stats.reviews += 2;
    }

    // 9. Notifications for Freelancer Hub topbar bell
    await Notification.insertMany([
      {
        recipientId: String(fp._id),
        recipientRole: 'FREELANCER',
        senderId: String(client._id),
        projectId: primaryProject._id,
        type: 'AGREEMENT_APPROVED',
        title: 'Agreement Rev 1 approved',
        message: `${client.name} approved Scope v1 for "${primaryProject.title}" (${baseBudget.toLocaleString()} ${currency}).`,
        link: `/freelancer/my-projects/${workspace._id}`,
        isRead: false,
        dedupeKey: `seed-${fp._id}-agreement-approved`,
      },
      {
        recipientId: String(fp._id),
        recipientRole: 'FREELANCER',
        senderId: 'system',
        projectId: primaryProject._id,
        type: 'PROJECT_STARTED',
        title: 'Project workspace ready',
        message: `Your Kanban board, milestones, and AI workspace tools are live for "${primaryProject.title}".`,
        link: `/freelancer/my-projects/${workspace._id}`,
        isRead: i % 2 === 0,
        dedupeKey: `seed-${fp._id}-project-started`,
      },
      ...(isCompleted
        ? [
            {
              recipientId: String(fp._id),
              recipientRole: 'FREELANCER',
              senderId: String(client._id),
              projectId: primaryProject._id,
              type: 'REVIEW_RECEIVED',
              title: 'New 5★ review received',
              message: `${client.name} posted a 5-star review for "${primaryProject.title}".`,
              link: '/freelancer/reviews',
              isRead: false,
              dedupeKey: `seed-${fp._id}-review-received`,
            },
          ]
        : []),
    ]);
    stats.notifications += isCompleted ? 3 : 2;
  }

  console.log('Full cross-user transactions seeded successfully:', stats);
  await mongoose.disconnect();
}

run().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
