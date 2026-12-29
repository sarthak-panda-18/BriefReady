import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { ClientProject } from '../models/ClientProject.js';
import { Freelancer } from '../models/Freelancer.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import { redactPII } from '../services/redact.js';
import { logActivity } from '../services/activity.js';
import { detectScopeChange } from '../services/scopeDetector.js';

const router = Router();

const createSchema = z.object({
  title: z.string().trim().min(1, 'Project title is required.').max(120),
  originalText: z.string().trim().min(1, 'Original request is required.').max(3000),
  categories: z.array(z.string().trim().min(1)).min(1, 'Select at least one category.'),
  subcategories: z.array(z.string().trim().min(1)).default([]),
  skills: z.array(z.string().trim().min(1)).default([]),
  brief: z
    .object({
      summary: z.string().default(''),
      goals: z.string().default(''),
      constraints: z.string().default(''),
      openQuestions: z.array(z.string()).default([]),
    })
    .default({}),
  deliverables: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        status: z.enum(['todo', 'in_progress', 'done']).default('todo'),
        dueDate: z.string().default(''),
      })
    )
    .default([]),
  budget: z.number().min(0).default(0),
  currency: z.string().trim().min(1).max(8).default('USD'),
  deadline: z.string().default(''),
});

function formatProject(doc) {
  const f = doc.assignedFreelancerId;
  const assignedFreelancer =
    f && typeof f === 'object' && f._id
      ? {
          id: String(f._id),
          name: f.name,
          headline: f.headline,
          field: f.field,
          rating: f.rating,
          completedWorks: f.completedWorks,
          isNewbie: f.completedWorks < 3,
          avatarInitials: f.avatarInitials,
        }
      : null;

  return {
    id: String(doc._id),
    title: doc.title,
    originalText: doc.originalText,
    categories: doc.categories || [],
    subcategories: doc.subcategories || [],
    skills: doc.skills || [],
    brief: doc.brief || { summary: '', goals: '', constraints: '', openQuestions: [] },
    deliverables: (doc.deliverables || []).map((d) => ({
      id: String(d._id),
      title: d.title,
      status: d.status,
      dueDate: d.dueDate || '',
    })),
    budget: doc.budget || 0,
    currency: doc.currency || 'USD',
    deadline: doc.deadline || '',
    status: doc.status,
    activeVersion: doc.activeVersion || 0,
    scopeVersions: (doc.scopeVersions || []).map((v) => ({
      id: String(v._id),
      version: v.version,
      summary: v.summary,
      deliverables: v.deliverables || [],
      budget: v.budget || 0,
      deadline: v.deadline || '',
      note: v.note || '',
      approvedAt: v.approvedAt,
    })),
    attachments: (doc.attachments || []).map((a) => ({
      id: String(a._id),
      name: a.name,
      url: a.url || '',
      kind: a.kind || 'attachment',
      uploadedBy: a.uploadedBy || 'Client',
      note: a.note || '',
      createdAt: a.createdAt,
    })),
    assignedFreelancer,
    proposals: (doc.proposals || []).map((p) => ({
      id: String(p._id),
      freelancerId: String(p.freelancerId),
      freelancerName: p.freelancerName,
      proposedBudget: p.proposedBudget,
      proposedDeadline: p.proposedDeadline || '',
      pitch: p.pitch,
      status: p.status,
      createdAt: p.createdAt,
    })),
    agreement: doc.agreement || { approved: false, approvedAt: null, agreedBudget: null, agreedDeadline: '', note: '' },
    negotiationHistory: (doc.negotiationHistory || []).map((m) => ({
      id: String(m._id),
      sender: m.sender,
      text: m.text,
      offerAmount: m.offerAmount,
      createdAt: m.createdAt,
    })),
    extensionRequests: (doc.extensionRequests || []).map((e) => ({
      id: String(e._id),
      requestedBy: e.requestedBy,
      requestedDeadline: e.requestedDeadline,
      reason: e.reason,
      status: e.status,
      createdAt: e.createdAt,
    })),
    review: doc.review || { rating: null, comment: '', createdAt: null },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

router.use(checkOrigin);
router.use(requireAuth);
router.use(async (req, res, next) => {
  try {
    await connectDB();
    const user = await User.findById(req.user.id).select('banned').lean();
    if (!user) return res.status(401).json({ ok: false, error: 'Authentication required.' });
    if (user.banned && req.method !== 'GET') {
      return res.status(403).json({
        ok: false,
        error: 'Account suspended — actions are disabled.',
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

// GET /api/client-projects
router.get('/', async (req, res, next) => {
  try {
    const docs = await ClientProject.find({ ownerId: req.user.id })
      .populate('assignedFreelancerId')
      .sort({ updatedAt: -1 })
      .lean();
    return res.status(200).json({ projects: docs.map(formatProject) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects
router.post('/', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid project data.',
      });
    }

    const d = parsed.data;
    const created = await ClientProject.create({
      ownerId: req.user.id,
      title: d.title,
      originalText: redactPII(d.originalText),
      categories: d.categories,
      subcategories: d.subcategories,
      skills: d.skills,
      brief: d.brief,
      deliverables: d.deliverables,
      budget: d.budget,
      currency: d.currency || 'USD',
      deadline: d.deadline,
      status: 'draft',
      negotiationHistory: [
        { sender: 'system', text: `Project "${d.title}" created as draft.` },
      ],
    });

    await logActivity(req.user.id, 'project', `Created "${d.title}"`, d.categories.join(', '));
    return res.status(201).json({ project: formatProject(created) });
  } catch (err) {
    return next(err);
  }
});

// Helper to fetch owned project
async function loadOwned(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    res.status(404).json({ ok: false, error: 'Project not found.' });
    return null;
  }
  const doc = await ClientProject.findOne({ _id: id, ownerId: req.user.id });
  if (!doc) {
    res.status(404).json({ ok: false, error: 'Project not found.' });
    return null;
  }
  return doc;
}

// PATCH /api/client-projects/:id — edit brief, budget, deadline, deliverables
router.patch('/:id', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const { title, brief, budget, deadline, deliverables, categories, subcategories, skills, status } = req.body || {};
    if (typeof title === 'string' && title.trim()) doc.title = title.trim().slice(0, 120);
    if (brief && typeof brief === 'object') {
      doc.brief = {
        summary: String(brief.summary ?? doc.brief.summary ?? ''),
        goals: String(brief.goals ?? doc.brief.goals ?? ''),
        constraints: String(brief.constraints ?? doc.brief.constraints ?? ''),
        openQuestions: Array.isArray(brief.openQuestions)
          ? brief.openQuestions.map(String)
          : doc.brief.openQuestions || [],
      };
    }
    if (typeof budget === 'number' && budget >= 0) doc.budget = budget;
    if (typeof deadline === 'string') doc.deadline = deadline;
    if (Array.isArray(categories) && categories.length > 0) doc.categories = categories.map(String);
    if (Array.isArray(subcategories)) doc.subcategories = subcategories.map(String);
    if (Array.isArray(skills)) doc.skills = skills.map(String);
    if (Array.isArray(deliverables)) {
      doc.deliverables = deliverables
        .filter((d) => d && String(d.title || '').trim())
        .map((d) => ({
          title: String(d.title).trim().slice(0, 160),
          status: ['todo', 'in_progress', 'done'].includes(d.status) ? d.status : 'todo',
          dueDate: String(d.dueDate || ''),
        }));
    }
    if (status && ['draft', 'approved', 'negotiating', 'in_progress', 'completed', 'cancelled'].includes(status)) {
      doc.status = status;
    }

    await doc.save();
    await doc.populate('assignedFreelancerId');
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/approve — approve brief & create new versioned scope (v1, v2...)
router.post('/:id/approve', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const note = String(req.body?.note || (doc.activeVersion === 0 ? 'Initial approved scope' : 'Updated approved scope')).slice(0, 200);
    const nextVersion = (doc.activeVersion || 0) + 1;
    doc.activeVersion = nextVersion;
    doc.scopeVersions.push({
      version: nextVersion,
      summary: doc.brief?.summary || doc.originalText,
      deliverables: (doc.deliverables || []).map((d) => d.title),
      budget: doc.budget,
      deadline: doc.deadline,
      note,
      approvedAt: new Date(),
    });
    if (doc.status === 'draft') doc.status = 'approved';
    doc.negotiationHistory.push({
      sender: 'system',
      text: `Brief approved as Scope v${nextVersion}: ${note}`,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(req.user.id, 'scope', `Approved Scope v${nextVersion} for "${doc.title}"`, note);
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/attachments
router.post('/:id/attachments', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const name = String(req.body?.name || '').trim().slice(0, 120);
    if (!name) return res.status(400).json({ ok: false, error: 'Attachment name is required.' });

    doc.attachments.push({
      name,
      url: String(req.body?.url || '').trim().slice(0, 500),
      kind: req.body?.kind === 'submission' ? 'submission' : 'attachment',
      uploadedBy: String(req.body?.uploadedBy || 'Client').slice(0, 60),
      note: String(req.body?.note || '').trim().slice(0, 300),
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(req.user.id, 'file', `Added file "${name}"`, doc.title);
    return res.status(201).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/proposals/demo — generate a realistic freelancer proposal to review
router.post('/:id/proposals/demo', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const primaryCategory = doc.categories?.[0];
    let freelancer = primaryCategory
      ? await Freelancer.findOne({ field: primaryCategory }).lean()
      : null;
    if (!freelancer) freelancer = await Freelancer.findOne().lean();
    if (!freelancer) return res.status(404).json({ ok: false, error: 'No freelancers available.' });

    const proposedBudget = Math.max(100, Math.round((doc.budget || 500) * 0.95));
    const proposedDeadline = doc.deadline || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    doc.proposals.push({
      freelancerId: freelancer._id,
      freelancerName: freelancer.name,
      proposedBudget,
      proposedDeadline,
      pitch: `I've completed ${freelancer.completedWorks} similar ${freelancer.field} projects and can deliver your v${doc.activeVersion || 1} scope cleanly on schedule.`,
      status: 'pending',
    });
    if (doc.status === 'approved' || doc.status === 'draft') doc.status = 'negotiating';
    doc.negotiationHistory.push({
      sender: 'freelancer',
      text: `${freelancer.name} submitted a proposal for ${doc.currency || 'USD'} ${proposedBudget} (target ${proposedDeadline}).`,
      offerAmount: proposedBudget,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(req.user.id, 'proposal', `New proposal from ${freelancer.name}`, `$${proposedBudget} · ${doc.title}`);
    return res.status(201).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/client-projects/:id/proposals/:proposalId — accept / reject
router.patch('/:id/proposals/:proposalId', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const action = req.body?.action;
    if (action !== 'accept' && action !== 'reject') {
      return res.status(400).json({ ok: false, error: 'Action must be accept or reject.' });
    }

    const proposal = doc.proposals.id(req.params.proposalId);
    if (!proposal) return res.status(404).json({ ok: false, error: 'Proposal not found.' });

    proposal.status = action === 'accept' ? 'accepted' : 'rejected';

    if (action === 'accept') {
      doc.assignedFreelancerId = proposal.freelancerId;
      doc.budget = proposal.proposedBudget;
      if (proposal.proposedDeadline) doc.deadline = proposal.proposedDeadline;
      doc.status = 'negotiating';
      doc.negotiationHistory.push({
        sender: 'system',
        text: `Proposal from ${proposal.freelancerName} accepted (${doc.currency || 'USD'} ${proposal.proposedBudget}). Ready for final agreement approval.`,
        offerAmount: proposal.proposedBudget,
      });
    } else {
      doc.negotiationHistory.push({
        sender: 'system',
        text: `Proposal from ${proposal.freelancerName} rejected.`,
      });
    }

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(
      req.user.id,
      'proposal',
      `${action === 'accept' ? 'Accepted' : 'Rejected'} ${proposal.freelancerName}'s proposal`,
      doc.title
    );
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/agreement — final agreement approval
router.post('/:id/agreement', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    doc.agreement = {
      approved: true,
      approvedAt: new Date(),
      agreedBudget: doc.budget,
      agreedDeadline: doc.deadline,
      note: String(req.body?.note || 'Final agreement signed off by client.').slice(0, 300),
    };
    doc.status = 'in_progress';
    doc.negotiationHistory.push({
      sender: 'system',
      text: `Final agreement approved (${doc.currency || 'USD'} ${doc.budget}${doc.deadline ? `, due ${doc.deadline}` : ''}). Project moved to In Progress.`,
      offerAmount: doc.budget,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(req.user.id, 'agreement', `Approved final agreement for "${doc.title}"`, `$${doc.budget}`);
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/messages — negotiation history message / counter-offer
router.post('/:id/messages', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (!text) return res.status(400).json({ ok: false, error: 'Message text is required.' });

    const offerAmount =
      typeof req.body?.offerAmount === 'number' && req.body.offerAmount >= 0
        ? req.body.offerAmount
        : null;

    doc.negotiationHistory.push({
      sender: 'client',
      text: redactPII(text),
      offerAmount,
    });
    if (offerAmount !== null) doc.budget = offerAmount;

    await doc.save();
    await doc.populate('assignedFreelancerId');
    return res.status(201).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/extensions/demo — simulate an extension request
router.post('/:id/extensions/demo', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const baseDate = doc.deadline ? new Date(doc.deadline) : new Date();
    baseDate.setDate(baseDate.getDate() + 5);
    const requestedDeadline = baseDate.toISOString().slice(0, 10);

    doc.extensionRequests.push({
      requestedBy: doc.assignedFreelancerId ? 'Assigned Freelancer' : 'Freelancer',
      requestedDeadline,
      reason: String(req.body?.reason || 'Need 5 extra days for QA testing and mobile polish.').slice(0, 500),
      status: 'pending',
    });
    doc.negotiationHistory.push({
      sender: 'freelancer',
      text: `Requested deadline extension to ${requestedDeadline}.`,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    return res.status(201).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/client-projects/:id/extensions/:extId — approve / reject
router.patch('/:id/extensions/:extId', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const action = req.body?.action;
    if (action !== 'approve' && action !== 'reject') {
      return res.status(400).json({ ok: false, error: 'Action must be approve or reject.' });
    }

    const ext = doc.extensionRequests.id(req.params.extId);
    if (!ext) return res.status(404).json({ ok: false, error: 'Extension request not found.' });

    ext.status = action === 'approve' ? 'approved' : 'rejected';
    if (action === 'approve') {
      doc.deadline = ext.requestedDeadline;
    }
    doc.negotiationHistory.push({
      sender: 'system',
      text: `Deadline extension to ${ext.requestedDeadline} ${ext.status}.`,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(
      req.user.id,
      'extension',
      `${action === 'approve' ? 'Approved' : 'Rejected'} deadline extension`,
      `${ext.requestedDeadline} · ${doc.title}`
    );
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/review — client-to-freelancer rating and review
router.post('/:id/review', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim().slice(0, 1000);
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ ok: false, error: 'Rating must be between 1 and 5.' });
    }

    doc.review = { rating, comment: redactPII(comment), createdAt: new Date() };
    doc.status = 'completed';
    doc.negotiationHistory.push({
      sender: 'system',
      text: `Project completed. Client left a ${rating}/5 review.`,
    });

    await doc.save();
    await doc.populate('assignedFreelancerId');
    await logActivity(req.user.id, 'review', `Reviewed "${doc.title}" (${rating}/5)`, comment.slice(0, 100));
    return res.status(200).json({ project: formatProject(doc) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/client-projects/:id/detect-scope-change — AI scope change detection
router.post('/:id/detect-scope-change', async (req, res, next) => {
  try {
    const doc = await loadOwned(req, res);
    if (!doc) return;

    const message = String(req.body?.message || '').trim().slice(0, 2000);
    if (!message) return res.status(400).json({ ok: false, error: 'Enter a message to check.' });

    const approvedSummary = doc.brief?.summary || doc.originalText;
    const approvedDeliverables = (doc.deliverables || []).map((d) => d.title);

    const analysis = await detectScopeChange({
      approvedSummary,
      approvedDeliverables,
      changeMessage: message,
    });

    return res.status(200).json({ analysis });
  } catch (err) {
    return next(err);
  }
});

export default router;
