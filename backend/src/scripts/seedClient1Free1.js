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
import { Freelancer as DirFreelancer } from '../models/Freelancer.js';
import { WorkRequest } from '../models/WorkRequest.js';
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
import WorkSubmission from '../freelancer/models/WorkSubmission.js';
import DeadlineExtensionRequest from '../freelancer/models/DeadlineExtensionRequest.js';
import Review from '../freelancer/models/Review.js';
import Notification from '../freelancer/models/Notification.js';

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

async function upsertDiscoveryProject({ title, category, description, deliverables, budget, duration, skills, client }) {
  let doc = await DiscoveryProject.findOne({ title });
  if (doc) return doc;
  const seedKey = `seed-c1-f1-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
  doc = await DiscoveryProject.create({
    seedKey,
    title,
    category,
    description,
    deliverables,
    budget,
    duration,
    requiredSkills: skills,
    clientInformation: {
      name: client.name,
      company: client.companyName || client.name,
      email: client.email,
      location: client.location || 'Bengaluru, India',
    },
    status: 'OPEN',
  });
  return doc;
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB.');

  const client1 = await User.findOne({ email: 'client1@gmail.com' });
  const client2 = await User.findOne({ email: 'client2@gmail.com' });
  const free1User = await User.findOne({ email: 'free1@gmail.com' });

  if (!client1 || !free1User) {
    throw new Error('Missing client1@gmail.com or free1@gmail.com. Run seedDemoUsers.js first.');
  }

  const fp = await FreelancerProfile.findOne({ userId: free1User._id });
  const dirFp = await DirFreelancer.findOne({ userId: free1User._id });
  if (!fp || !dirFp) {
    throw new Error('Missing FreelancerProfile or directory Freelancer for free1@gmail.com.');
  }

  const c2 = client2 || client1;

  // 1. Seed 3 extra WorkRequests for Client Requests tab (so free1 has 4 total)
  const requestSpecs = [
    {
      owner: client1,
      title: 'SaaS Billing & Analytics Dashboard',
      field: 'Web Development',
      budget: 3800,
      currency: 'USD',
      status: 'negotiating',
      description: 'Build a multi-tenant Stripe billing console with MRR charts, invoice PDFs, and usage-based metering alerts.',
      priceChangeRequest: {
        requestedBudget: 4300,
        reason: 'Adding role-based export permissions and webhook retry console requires ~10 extra hours.',
        status: 'pending',
        requestedAt: daysFromNow(-1),
      },
      messages: [
        { sender: 'system', text: 'Request assigned to Arjun Rao with initial budget USD 3,800.', offerAmount: 3800, createdAt: daysFromNow(-4) },
        { sender: 'client', text: 'Can we also include an admin webhook retry log on the billing page?', offerAmount: null, createdAt: daysFromNow(-3) },
        { sender: 'freelancer', text: 'Yes! I can include webhook retries + CSV exports for USD 4,300 total.', offerAmount: 4300, createdAt: daysFromNow(-1) },
      ],
    },
    {
      owner: c2,
      title: 'Mobile Checkout API Optimization',
      field: 'Backend & APIs',
      budget: 1950,
      currency: 'USD',
      status: 'assigned',
      description: 'Profile and optimize checkout latency under 250ms p95, add Redis caching for cart validation, and harden idempotency keys.',
      priceChangeRequest: { requestedBudget: null, reason: '', status: 'none', requestedAt: null },
      messages: [
        { sender: 'system', text: 'Request assigned to Arjun Rao with initial budget USD 1,950.', offerAmount: 1950, createdAt: daysFromNow(-2) },
        { sender: 'client', text: 'Sharing access once you confirm availability for a kickoff call tomorrow.', offerAmount: null, createdAt: daysFromNow(-1) },
      ],
    },
    {
      owner: client1,
      title: 'Brand Identity & Design System Kit',
      field: 'UI/UX Design',
      budget: 2600,
      currency: 'USD',
      status: 'completed',
      description: 'Deliver responsive component tokens, light/dark surface variables, typography scale, and Figma documentation for BriefReady.',
      priceChangeRequest: { requestedBudget: null, reason: '', status: 'none', requestedAt: null },
      messages: [
        { sender: 'system', text: 'Request assigned to Arjun Rao with initial budget USD 2,600.', offerAmount: 2600, createdAt: daysFromNow(-22) },
        { sender: 'freelancer', text: 'All light/dark tokens and component specs have been handed over and verified.', offerAmount: null, createdAt: daysFromNow(-6) },
        { sender: 'client', text: 'Looks super crisp! Marking this approved and leaving a review.', offerAmount: null, createdAt: daysFromNow(-5) },
      ],
    },
  ];

  let addedRequests = 0;
  for (const spec of requestSpecs) {
    const exists = await WorkRequest.findOne({ freelancerId: dirFp._id, title: spec.title });
    if (!exists) {
      await WorkRequest.create({
        ownerId: spec.owner._id,
        freelancerId: dirFp._id,
        title: spec.title,
        field: spec.field,
        description: spec.description,
        budget: spec.budget,
        currency: spec.currency,
        status: spec.status,
        priceChangeRequest: spec.priceChangeRequest,
        messages: spec.messages,
      });
      addedRequests++;
    }
  }

  // 2. Seed 3 rich DiscoveryProjects + full end-to-end Freelancer Hub transactions
  const pActive = await upsertDiscoveryProject({
    title: 'SaaS Billing & Analytics Dashboard',
    category: 'Web Development',
    description: 'Build a multi-tenant Stripe billing console with MRR charts, invoice PDF downloads, role permissions, and usage-based alerts.',
    deliverables: ['Stripe Webhook Sync', 'MRR & Churn Charts', 'Invoice PDF Export', 'Role-Based Access Control'],
    budget: { min: 3500, max: 4500, currency: 'USD' },
    duration: '4 weeks',
    skills: ['React', 'Node.js', 'MongoDB', 'Stripe'],
    client: client1,
  });

  const pCompleted = await upsertDiscoveryProject({
    title: 'Brand Identity & Design System Kit',
    category: 'UI/UX Design',
    description: 'Deliver responsive component tokens, light/dark surface variables, typography scale, and production-ready documentation.',
    deliverables: ['Color & Surface Tokens', 'Component Library', 'Dark Mode Parity', 'Usage Guidelines'],
    budget: { min: 2200, max: 3000, currency: 'USD' },
    duration: '3 weeks',
    skills: ['Figma', 'Design Systems', 'CSS', 'UI/UX'],
    client: client1,
  });

  const pReady = await upsertDiscoveryProject({
    title: 'Mobile Checkout API Optimization',
    category: 'Backend & APIs',
    description: 'Reduce checkout p95 latency under 250ms with Redis cart caching, database indexing, and strict idempotency keys.',
    deliverables: ['Load Test Baseline', 'Redis Caching Layer', 'Idempotency Hardening', 'Observability Dashboard'],
    budget: { min: 1700, max: 2200, currency: 'USD' },
    duration: '2 weeks',
    skills: ['Node.js', 'Redis', 'MongoDB', 'REST APIs'],
    client: client1,
  });

  // Helper to seed full pipeline idempotently
  async function ensurePipeline({
    project,
    budget,
    deadlineDays,
    wsStatus,
    launchWorkspace = true,
    tasks = [],
    milestones = [],
    submission = null,
    extension = null,
    clientReview = null,
    offers = [],
    messages = [],
  }) {
    let proposal = await Proposal.findOne({ projectId: project._id, freelancerId: fp._id });
    if (!proposal) {
      proposal = await Proposal.create({
        projectId: project._id,
        freelancerId: fp._id,
        coverLetter: `Hi ${client1.name}, excited to deliver "${project.title}" with clean milestone checkpoints and full scope clarity.`,
        proposedBudget: budget,
        estimatedDuration: project.duration,
        proposedApproach: 'Audit brief requirements, deliver weekly staging milestones, and finalize QA sign-off.',
        status: 'ACCEPTED',
        latestClientResponse: 'Approved! Let us lock the agreement.',
      });
    }

    let neg = await Negotiation.findOne({ proposalId: proposal._id });
    if (!neg) {
      neg = await Negotiation.create({
        proposalId: proposal._id,
        projectId: project._id,
        freelancerId: fp._id,
        clientId: String(client1._id),
        status: 'AGREED',
        currentRevision: offers.length || 1,
        agreedBudget: { amount: budget, currency: 'USD' },
        agreedDeadline: daysFromNow(deadlineDays),
      });

      if (messages.length) {
        await NegotiationMessage.insertMany(messages.map((m) => ({ negotiationId: neg._id, ...m })));
      }
      if (offers.length) {
        await NegotiationOffer.insertMany(offers.map((o) => ({ negotiationId: neg._id, ...o })));
      }
      await NegotiationEvent.insertMany([
        {
          negotiationId: neg._id,
          eventType: 'OFFER_ACCEPTED',
          actorRole: 'CLIENT',
          actorId: String(client1._id),
          summary: `Accepted final budget of USD ${budget.toLocaleString()}`,
        },
        {
          negotiationId: neg._id,
          eventType: 'AGREEMENT_FINALIZED',
          actorRole: 'SYSTEM',
          actorId: 'system',
          summary: `Agreement Rev ${offers.length || 1} dual-approved`,
        },
      ]);
    }

    let agreement = await Agreement.findOne({ negotiationId: neg._id });
    if (!agreement) {
      agreement = await Agreement.create({
        negotiationId: neg._id,
        projectId: project._id,
        proposalId: proposal._id,
        freelancerId: fp._id,
        clientId: String(client1._id),
        revision: offers.length || 1,
        finalBudget: budget,
        currency: 'USD',
        finalDeadline: daysFromNow(deadlineDays),
        projectDescription: project.description,
        agreedDeliverables: project.deliverables,
        finalScope: `Complete "${project.title}" covering ${project.deliverables.join(', ')}.`,
        additionalTerms: 'Scope expansions require written counter-offer approval.',
        freelancerApproval: { status: 'APPROVED', approvedAt: daysFromNow(-8), approvedBy: String(fp._id), revision: offers.length || 1 },
        clientApproval: { status: 'APPROVED', approvedAt: daysFromNow(-7), approvedBy: String(client1._id), revision: offers.length || 1 },
        status: 'AGREED',
        finalizedAt: daysFromNow(-7),
      });
      neg.activeAgreementId = agreement._id;
      await neg.save();
    }

    if (!launchWorkspace) return { project, proposal, agreement, workspace: null };

    let ws = await ProjectWorkspace.findOne({ agreementId: agreement._id });
    if (!ws) {
      ws = await ProjectWorkspace.create({
        projectId: project._id,
        agreementId: agreement._id,
        freelancerId: fp._id,
        clientId: String(client1._id),
        status: wsStatus,
        startDate: daysFromNow(-14),
        deadline: daysFromNow(deadlineDays),
      });
    }

    const existingTaskCount = await Task.countDocuments({ workspaceId: ws._id });
    if (existingTaskCount === 0 && tasks.length) {
      await Task.insertMany(tasks.map((t) => ({ workspaceId: ws._id, ...t })));
    }

    const existingMsCount = await Milestone.countDocuments({ workspaceId: ws._id });
    if (existingMsCount === 0 && milestones.length) {
      await Milestone.insertMany(milestones.map((m) => ({ workspaceId: ws._id, ...m })));
    }

    if (submission) {
      const existsSub = await WorkSubmission.findOne({ workspaceId: ws._id });
      if (!existsSub) {
        await WorkSubmission.create({
          workspaceId: ws._id,
          projectId: project._id,
          freelancerId: fp._id,
          ...submission,
        });
      }
    }

    if (extension) {
      const existsExt = await DeadlineExtensionRequest.findOne({ workspaceId: ws._id });
      if (!existsExt) {
        await DeadlineExtensionRequest.create({
          workspaceId: ws._id,
          projectId: project._id,
          agreementId: agreement._id,
          freelancerId: fp._id,
          clientId: String(client1._id),
          ...extension,
        });
      }
    }

    if (clientReview) {
      const existsRev = await Review.findOne({
        projectId: project._id,
        reviewType: 'CLIENT_TO_FREELANCER',
      });
      if (!existsRev) {
        await Review.create({
          projectId: project._id,
          agreementId: agreement._id,
          workspaceId: ws._id,
          reviewerId: String(client1._id),
          revieweeId: String(fp._id),
          reviewerRole: 'CLIENT',
          reviewType: 'CLIENT_TO_FREELANCER',
          ...clientReview,
        });
      }
    }

    return { project, proposal, agreement, workspace: ws };
  }

  // Pipeline A: ACTIVE workspace (60% done, counter-offers, submission, pending extension)
  const pipeA = await ensurePipeline({
    project: pActive,
    budget: 4100,
    deadlineDays: 14,
    wsStatus: 'ACTIVE',
    launchWorkspace: true,
    messages: [
      { senderId: String(client1._id), senderRole: 'CLIENT', senderName: client1.name, message: 'Original estimate was $3,800 — can we include webhook retries?', messageType: 'TEXT' },
      { senderId: String(fp._id), senderRole: 'FREELANCER', senderName: free1User.name, message: 'Yes, adding webhook retries and CSV export brings it to $4,100.', messageType: 'TEXT' },
      { senderId: 'system', senderRole: 'SYSTEM', senderName: 'BriefReady', message: 'Agreement Rev 2 approved at USD 4,100.', messageType: 'AGREEMENT_UPDATE' },
    ],
    offers: [
      {
        offerType: 'BUDGET',
        proposedBy: 'CLIENT',
        proposedById: String(client1._id),
        previousValue: 3800,
        proposedValue: 3800,
        currency: 'USD',
        reason: 'Initial target budget for core dashboard.',
        status: 'REJECTED',
        respondedBy: String(fp._id),
        respondedByRole: 'FREELANCER',
        respondedAt: daysFromNow(-9),
        revisionNumber: 1,
      },
      {
        offerType: 'BUDGET',
        proposedBy: 'FREELANCER',
        proposedById: String(fp._id),
        previousValue: 3800,
        proposedValue: 4100,
        currency: 'USD',
        reason: 'Includes webhook retry log and CSV invoice export.',
        status: 'ACCEPTED',
        respondedBy: String(client1._id),
        respondedByRole: 'CLIENT',
        respondedAt: daysFromNow(-7),
        revisionNumber: 2,
      },
    ],
    tasks: [
      { title: 'Stripe webhook signature verification', description: 'Verify invoice.paid and subscription.updated events.', status: 'COMPLETED', priority: 'HIGH', completedAt: daysFromNow(-6), deadline: daysFromNow(-5) },
      { title: 'MRR & churn analytics aggregation API', description: 'MongoDB pipeline for trailing 12-month SaaS metrics.', status: 'COMPLETED', priority: 'HIGH', completedAt: daysFromNow(-3), deadline: daysFromNow(-2) },
      { title: 'Invoice PDF export template', description: 'Clean monochrome PDF receipt generator.', status: 'COMPLETED', priority: 'MEDIUM', completedAt: daysFromNow(-1), deadline: daysFromNow(1) },
      { title: 'Webhook retry console UI', description: 'Allow admins to inspect and replay failed events.', status: 'IN_REVIEW', priority: 'MEDIUM', deadline: daysFromNow(4) },
      { title: 'Usage metering alert thresholds', description: 'Trigger email/in-app alert at 80% and 100% quota.', status: 'IN_PROGRESS', priority: 'URGENT', deadline: daysFromNow(6) },
    ],
    milestones: [
      { title: 'Milestone 1: Billing API & Webhooks', description: 'Stripe integration and test fixtures.', targetDate: daysFromNow(-3), status: 'COMPLETED', completedAt: daysFromNow(-3) },
      { title: 'Milestone 2: Analytics & PDF Invoices', description: 'Charts, export flows, and staging deploy.', targetDate: daysFromNow(5), status: 'IN_PROGRESS' },
      { title: 'Milestone 3: Alerts & QA Handover', description: 'Load tests and final client walkthrough.', targetDate: daysFromNow(14), status: 'PENDING' },
    ],
    submission: {
      description: 'Submitted staging build covering Stripe webhook sync, MRR dashboard charts, and downloadable invoice PDFs.',
      deliverables: ['Stripe Webhook Sync', 'MRR & Churn Charts', 'Invoice PDF Export'],
      status: 'UNDER_REVIEW',
      clientFeedback: 'Charts look great! Checking invoice line-item rounding before sign-off.',
      revisionNumber: 1,
      submittedAt: daysFromNow(-1),
    },
    extension: {
      previousDeadline: daysFromNow(14),
      requestedDeadline: daysFromNow(19),
      reason: 'Adding multi-currency tax breakdown verification on invoice exports requires 5 extra buffer days.',
      additionalExplanation: 'No extra cost — keeps existing approved budget of USD 4,100.',
      status: 'PENDING',
      requestedAt: daysFromNow(-1),
    },
  });

  // Pipeline B: COMPLETED workspace (100% done, approved submission, received review, ready for free1 to review client1!)
  const pipeB = await ensurePipeline({
    project: pCompleted,
    budget: 2600,
    deadlineDays: -3,
    wsStatus: 'COMPLETED',
    launchWorkspace: true,
    messages: [
      { senderId: String(client1._id), senderRole: 'CLIENT', senderName: client1.name, message: 'We need light/dark token parity across all portal screens.', messageType: 'TEXT' },
      { senderId: String(fp._id), senderRole: 'FREELANCER', senderName: free1User.name, message: 'Delivered all tokens, components, and verified contrast in both themes!', messageType: 'TEXT' },
    ],
    offers: [
      {
        offerType: 'BUDGET',
        proposedBy: 'FREELANCER',
        proposedById: String(fp._id),
        previousValue: 2600,
        proposedValue: 2600,
        currency: 'USD',
        reason: 'Fixed price for complete design system kit.',
        status: 'ACCEPTED',
        respondedBy: String(client1._id),
        respondedByRole: 'CLIENT',
        respondedAt: daysFromNow(-16),
        revisionNumber: 1,
      },
    ],
    tasks: [
      { title: 'Audit light/dark surface tokens', description: 'Ensure WCAG AA contrast everywhere.', status: 'COMPLETED', priority: 'HIGH', completedAt: daysFromNow(-10), deadline: daysFromNow(-11) },
      { title: 'Document typography & spacing scale', description: 'Space Grotesk, Geist, and Geist Mono tokens.', status: 'COMPLETED', priority: 'MEDIUM', completedAt: daysFromNow(-8), deadline: daysFromNow(-8) },
      { title: 'Build reusable Figma component variants', description: 'Buttons, badges, cards, and inputs.', status: 'COMPLETED', priority: 'HIGH', completedAt: daysFromNow(-6), deadline: daysFromNow(-5) },
      { title: 'Final QA & token export JSON', description: 'Handed over tokens + CSS custom properties.', status: 'COMPLETED', priority: 'MEDIUM', completedAt: daysFromNow(-4), deadline: daysFromNow(-3) },
    ],
    milestones: [
      { title: 'Token Audit & Foundations', description: 'Color, radius, and shadow tokens.', targetDate: daysFromNow(-10), status: 'COMPLETED', completedAt: daysFromNow(-10) },
      { title: 'Component Library Handover', description: 'Figma + code parity check.', targetDate: daysFromNow(-4), status: 'COMPLETED', completedAt: daysFromNow(-4) },
    ],
    submission: {
      description: 'Final design system kit with full light/dark variables, component documentation, and verified contrast checks.',
      deliverables: ['Color & Surface Tokens', 'Component Library', 'Dark Mode Parity', 'Usage Guidelines'],
      status: 'APPROVED',
      clientFeedback: 'Spot-on execution and fast turnaround. Approved!',
      revisionNumber: 1,
      submittedAt: daysFromNow(-4),
    },
    clientReview: {
      categoryRatings: {
        workQuality: 5,
        communication: 5,
        timeliness: 5,
        professionalism: 5,
        technicalSkills: 5,
      },
      overallRating: 5,
      comment: 'Arjun delivered an exceptionally clean design system with zero contrast defects across light and dark modes.',
      experienceFeedback: 'Proactive updates at every milestone. Would hire again immediately.',
    },
  });

  // Pipeline C: AGREED agreement awaiting workspace launch (shows under "Ready to Launch Workspace")
  const pipeC = await ensurePipeline({
    project: pReady,
    budget: 1950,
    deadlineDays: 16,
    wsStatus: 'ACTIVE',
    launchWorkspace: false,
    messages: [
      { senderId: String(client1._id), senderRole: 'CLIENT', senderName: client1.name, message: 'Agreement looks great — feel free to launch the project workspace when ready!', messageType: 'TEXT' },
    ],
    offers: [
      {
        offerType: 'BUDGET',
        proposedBy: 'FREELANCER',
        proposedById: String(fp._id),
        previousValue: 1950,
        proposedValue: 1950,
        currency: 'USD',
        reason: 'Fixed fee for Redis caching + checkout profiling.',
        status: 'ACCEPTED',
        respondedBy: String(client1._id),
        respondedByRole: 'CLIENT',
        respondedAt: daysFromNow(-1),
        revisionNumber: 1,
      },
    ],
  });

  // 3. Notifications for free1
  const notifs = [
    {
      recipientId: String(fp._id),
      recipientRole: 'FREELANCER',
      projectId: pActive._id,
      type: 'NEW_MESSAGE',
      title: 'Client commented on your submission',
      message: `${client1.name} reviewed "SaaS Billing & Analytics Dashboard" staging build.`,
      link: pipeA.workspace ? `/freelancer/my-projects/${pipeA.workspace._id}?tab=deliverables` : '/freelancer/my-projects',
      dedupeKey: `seed-free1-sub-${pActive._id}`,
    },
    {
      recipientId: String(fp._id),
      recipientRole: 'FREELANCER',
      projectId: pCompleted._id,
      type: 'REVIEW_RECEIVED',
      title: 'New 5.0★ Review Received',
      message: `${client1.name} rated you 5/5 on "Brand Identity & Design System Kit". Leave a review back!`,
      link: pipeB.workspace ? `/freelancer/my-projects/${pipeB.workspace._id}?tab=reviews` : '/freelancer/reviews',
      dedupeKey: `seed-free1-rev-${pCompleted._id}`,
    },
    {
      recipientId: String(fp._id),
      recipientRole: 'FREELANCER',
      projectId: pReady._id,
      type: 'AGREEMENT_FINALIZED',
      title: 'Agreement Approved — Ready to Launch',
      message: `"Mobile Checkout API Optimization" is approved and ready to launch its workspace.`,
      link: '/freelancer/my-projects',
      dedupeKey: `seed-free1-ready-${pReady._id}`,
    },
  ];
  for (const n of notifs) {
    await Notification.updateOne({ dedupeKey: n.dedupeKey }, { $setOnInsert: n }, { upsert: true });
  }

  console.log('Seed complete for client1 & free1:', {
    addedWorkRequests: addedRequests,
    activeWorkspace: pipeA.workspace?._id,
    completedWorkspace: pipeB.workspace?._id,
    readyToLaunchAgreement: pipeC.agreement?._id,
  });

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
