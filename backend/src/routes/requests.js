import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { WorkRequest, REQUEST_STATUSES } from '../models/WorkRequest.js';
import { Freelancer } from '../models/Freelancer.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import { redactPII } from '../services/redact.js';

const router = Router();

const createRequestSchema = z
  .object({
    freelancerId: z.string().min(1, 'Please select a freelancer.'),
    title: z.string().trim().min(1, 'Request title is required.').max(120),
    field: z.string().trim().min(1, 'Field is required.').max(80),
    description: z.string().trim().min(1, 'Description is required.').max(2000),
    budget: z.number().min(0, 'Budget must be 0 or higher.'),
    currency: z.string().trim().min(1).max(8).optional(),
  })
  .strict();

const updateStatusSchema = z
  .object({
    status: z.enum(REQUEST_STATUSES),
  })
  .strict();

const addMessageSchema = z
  .object({
    text: z.string().trim().min(1, 'Message cannot be empty.').max(1000),
    offerAmount: z.number().min(0).nullable().optional(),
  })
  .strict();

const simulatePriceRequestSchema = z
  .object({
    requestedBudget: z.number().min(0).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .optional();

const respondPriceRequestSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    approvedBudget: z.number().min(0).optional(),
  })
  .strict();

router.use(checkOrigin);
router.use(requireAuth);

router.use(async (req, res, next) => {
  try {
    const conn = await connectDB();
    if (!conn) {
      return res.status(503).json({ ok: false, error: 'Database is not configured.' });
    }

    const user = await User.findById(req.user.id).select('banned').lean();
    if (!user) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }

    if (user.banned && req.method !== 'GET') {
      return res.status(403).json({
        ok: false,
        error: 'Your account is permanently banned due to repeated fake requests.',
      });
    }

    return next();
  } catch (err) {
    return next(err);
  }
});

function formatRequest(doc) {
  const f = doc.freelancerId;
  const freelancer =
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
          accentColor: f.accentColor,
        }
      : null;

  const owner = doc.ownerId;
  const client =
    owner && typeof owner === 'object' && owner._id
      ? {
          id: String(owner._id),
          name: owner.name || 'Client',
          email: owner.email || '',
        }
      : null;

  return {
    id: String(doc._id),
    title: doc.title,
    field: doc.field,
    description: doc.description,
    budget: doc.budget,
    currency: doc.currency || 'USD',
    status: doc.status,
    client,
    priceChangeRequest: doc.priceChangeRequest?.status && doc.priceChangeRequest.status !== 'none'
      ? {
          requestedBudget: doc.priceChangeRequest.requestedBudget,
          reason: doc.priceChangeRequest.reason || '',
          status: doc.priceChangeRequest.status,
          requestedAt: doc.priceChangeRequest.requestedAt,
        }
      : {
          requestedBudget: null,
          reason: '',
          status: 'none',
          requestedAt: null,
        },
    freelancer,
    messages: (doc.messages || []).map((m) => ({
      id: String(m._id),
      sender: m.sender,
      text: m.text,
      offerAmount: m.offerAmount,
      createdAt: m.createdAt,
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function getRequestAccessFilter(req, id) {
  if (req.user.role === 'freelancer') {
    const dirProfile = await Freelancer.findOne({ userId: req.user.id }).select('_id').lean();
    if (!dirProfile) return null;
    return id ? { _id: id, freelancerId: dirProfile._id } : { freelancerId: dirProfile._id };
  }
  return id ? { _id: id, ownerId: req.user.id } : { ownerId: req.user.id };
}

// GET /api/requests
router.get('/', async (req, res, next) => {
  try {
    const filter = await getRequestAccessFilter(req);
    if (!filter) {
      return res.status(200).json({ requests: [] });
    }

    const docs = await WorkRequest.find(filter)
      .populate('freelancerId')
      .populate('ownerId', 'name email')
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      requests: docs.map(formatRequest),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/requests
router.post('/', async (req, res, next) => {
  try {
    const parsed = createRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid request data.',
      });
    }

    const { freelancerId, title, field, description, budget, currency = 'USD' } = parsed.data;
    if (!mongoose.isValidObjectId(freelancerId)) {
      return res.status(400).json({ ok: false, error: 'Invalid freelancer ID.' });
    }

    const freelancer = await Freelancer.findById(freelancerId).lean();
    if (!freelancer) {
      return res.status(404).json({ ok: false, error: 'Freelancer not found.' });
    }

    const created = await WorkRequest.create({
      ownerId: req.user.id,
      freelancerId,
      title,
      field,
      description: redactPII(description),
      budget,
      currency,
      status: 'assigned',
      messages: [
        {
          sender: 'system',
          text: `Request assigned to ${freelancer.name} with initial budget ${currency} ${budget.toLocaleString()}.`,
          offerAmount: budget,
        },
      ],
    });

    const populated = await WorkRequest.findById(created._id)
      .populate('freelancerId')
      .lean();

    return res.status(201).json({
      request: formatRequest(populated),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/requests/:id/status
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid status.',
      });
    }

    const isFreelancer = req.user.role === 'freelancer';
    if (!isFreelancer && parsed.data.status !== 'cancelled') {
      return res.status(403).json({
        ok: false,
        error: 'Progress stages are updated by the assigned freelancer.',
      });
    }

    const accessFilter = await getRequestAccessFilter(req, id);
    if (!accessFilter) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const updated = await WorkRequest.findOneAndUpdate(
      accessFilter,
      {
        $set: { status: parsed.data.status },
        $push: {
          messages: {
            sender: 'system',
            text: `Status changed to "${parsed.data.status.replace('_', ' ')}".`,
            offerAmount: null,
          },
        },
      },
      { returnDocument: 'after', runValidators: true }
    )
      .populate('freelancerId')
      .populate('ownerId', 'name email')
      .lean();

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    return res.status(200).json({
      request: formatRequest(updated),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/requests/:id/messages
router.post('/:id/messages', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const parsed = addMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid message.',
      });
    }

    const isFreelancer = req.user.role === 'freelancer';
    const accessFilter = await getRequestAccessFilter(req, id);
    if (!accessFilter) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const existing = await WorkRequest.findOne(accessFilter).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const hasOffer = typeof parsed.data.offerAmount === 'number';
    if (!isFreelancer && hasOffer && existing.priceChangeRequest?.status !== 'pending') {
      return res.status(403).json({
        ok: false,
        error:
          'Budget is locked after assignment. It can only be changed if the freelancer requests a higher price.',
      });
    }

    const cleanText = redactPII(parsed.data.text);
    const updateObj = {
      $push: {
        messages: {
          sender: isFreelancer ? 'freelancer' : 'client',
          text: cleanText,
          offerAmount: hasOffer ? parsed.data.offerAmount : null,
        },
      },
    };

    if (hasOffer && isFreelancer) {
      updateObj.$set = {
        status: 'negotiating',
        priceChangeRequest: {
          requestedBudget: parsed.data.offerAmount,
          reason: cleanText,
          status: 'pending',
          requestedAt: new Date(),
        },
      };
    } else if (hasOffer) {
      updateObj.$set = {
        budget: parsed.data.offerAmount,
        status: 'negotiating',
        'priceChangeRequest.status': 'approved',
      };
    }

    const updated = await WorkRequest.findOneAndUpdate(
      accessFilter,
      updateObj,
      { returnDocument: 'after', runValidators: true }
    )
      .populate('freelancerId')
      .populate('ownerId', 'name email')
      .lean();

    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    return res.status(200).json({
      request: formatRequest(updated),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/requests/:id/price-request/demo
// Simulates a freelancer asking for a higher price so the client can unlock and adjust the budget
router.post('/:id/price-request/demo', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const parsed = simulatePriceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid price request.',
      });
    }

    const existing = await WorkRequest.findOne({ _id: id, ownerId: req.user.id })
      .populate('freelancerId')
      .lean();
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const defaultHigher = Math.max(
      existing.budget + 100,
      Math.round(existing.budget * 1.2)
    );
    const requestedBudget =
      typeof parsed.data?.requestedBudget === 'number'
        ? parsed.data.requestedBudget
        : defaultHigher;

    if (requestedBudget <= existing.budget) {
      return res.status(400).json({
        ok: false,
        error: 'Requested price must be higher than the current budget.',
      });
    }

    const currency = existing.currency || 'USD';
    const reason =
      parsed.data?.reason?.trim() ||
      'Scope requires additional revisions and responsive polish beyond the initial estimate.';

    const updated = await WorkRequest.findOneAndUpdate(
      { _id: id, ownerId: req.user.id },
      {
        $set: {
          status: 'negotiating',
          priceChangeRequest: {
            requestedBudget,
            reason,
            status: 'pending',
            requestedAt: new Date(),
          },
        },
        $push: {
          messages: {
            sender: 'freelancer',
            text: `Requested a higher budget of ${currency} ${requestedBudget.toLocaleString()}: ${reason}`,
            offerAmount: requestedBudget,
          },
        },
      },
      { returnDocument: 'after', runValidators: true }
    )
      .populate('freelancerId')
      .lean();

    return res.status(200).json({
      request: formatRequest(updated),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/requests/:id/price-request
router.patch('/:id/price-request', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    const parsed = respondPriceRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid response.',
      });
    }

    const existing = await WorkRequest.findOne({ _id: id, ownerId: req.user.id }).lean();
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Request not found.' });
    }

    if (existing.priceChangeRequest?.status !== 'pending') {
      return res.status(400).json({
        ok: false,
        error: 'No pending freelancer price request to respond to.',
      });
    }

    const currency = existing.currency || 'USD';
    let updateObj;

    if (parsed.data.action === 'approve') {
      const nextBudget =
        typeof parsed.data.approvedBudget === 'number'
          ? parsed.data.approvedBudget
          : existing.priceChangeRequest.requestedBudget;

      if (nextBudget < existing.budget) {
        return res.status(400).json({
          ok: false,
          error: 'Updated budget cannot be lower than the initial locked budget.',
        });
      }

      updateObj = {
        $set: {
          budget: nextBudget,
          'priceChangeRequest.status': 'approved',
        },
        $push: {
          messages: {
            sender: 'system',
            text: `Client approved the updated budget: ${currency} ${nextBudget.toLocaleString()}.`,
            offerAmount: nextBudget,
          },
        },
      };
    } else {
      updateObj = {
        $set: {
          'priceChangeRequest.status': 'rejected',
        },
        $push: {
          messages: {
            sender: 'system',
            text: `Client declined the higher price request. Budget remains ${currency} ${existing.budget.toLocaleString()}.`,
            offerAmount: null,
          },
        },
      };
    }

    const updated = await WorkRequest.findOneAndUpdate(
      { _id: id, ownerId: req.user.id },
      updateObj,
      { returnDocument: 'after', runValidators: true }
    )
      .populate('freelancerId')
      .lean();

    return res.status(200).json({
      request: formatRequest(updated),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
