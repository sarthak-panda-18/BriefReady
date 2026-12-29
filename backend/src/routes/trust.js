import { Router } from 'express';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { Report } from '../models/Report.js';
import { Appeal } from '../models/Appeal.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import { logActivity } from '../services/activity.js';
import { redactPII } from '../services/redact.js';
import { REPORT_REASONS } from '../constants/catalog.js';

const router = Router();

const createReportSchema = z
  .object({
    freelancerId: z.string().nullable().optional(),
    freelancerName: z.string().trim().min(1, 'Freelancer name is required.').max(120),
    reason: z.string().trim().min(1, 'Reason is required.').max(160),
    description: z.string().trim().min(1, 'Description is required.').max(1500),
    evidenceUrl: z.string().trim().max(500).optional().default(''),
    evidenceNote: z.string().trim().max(500).optional().default(''),
  })
  .strict();

const createAppealSchema = z
  .object({
    strikeNumber: z.number().int().min(1).max(3),
    explanation: z.string().trim().min(1, 'Explanation is required.').max(1500),
    evidenceUrl: z.string().trim().max(500).optional().default(''),
  })
  .strict();

router.use(checkOrigin);
router.use(requireAuth);
router.use(async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

// GET /api/trust/reports
router.get('/reports', async (req, res, next) => {
  try {
    const docs = await Report.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({
      reasons: REPORT_REASONS,
      reports: docs.map((d) => ({
        id: String(d._id),
        freelancerName: d.freelancerName,
        reason: d.reason,
        description: d.description,
        evidenceUrl: d.evidenceUrl,
        evidenceNote: d.evidenceNote,
        status: d.status,
        createdAt: d.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/trust/reports
router.post('/reports', async (req, res, next) => {
  try {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid report data.',
      });
    }

    const doc = await Report.create({
      ownerId: req.user.id,
      freelancerId: parsed.data.freelancerId || null,
      freelancerName: parsed.data.freelancerName,
      reason: parsed.data.reason,
      description: redactPII(parsed.data.description),
      evidenceUrl: parsed.data.evidenceUrl,
      evidenceNote: redactPII(parsed.data.evidenceNote),
    });

    await logActivity(
      req.user.id,
      'report',
      `Reported ${doc.freelancerName}`,
      doc.reason
    );

    return res.status(201).json({
      report: {
        id: String(doc._id),
        freelancerName: doc.freelancerName,
        reason: doc.reason,
        description: doc.description,
        evidenceUrl: doc.evidenceUrl,
        evidenceNote: doc.evidenceNote,
        status: doc.status,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/trust/appeals
router.get('/appeals', async (req, res, next) => {
  try {
    const docs = await Appeal.find({ ownerId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({
      appeals: docs.map((d) => ({
        id: String(d._id),
        strikeNumber: d.strikeNumber,
        explanation: d.explanation,
        evidenceUrl: d.evidenceUrl,
        status: d.status,
        createdAt: d.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/trust/appeals
router.post('/appeals', async (req, res, next) => {
  try {
    const parsed = createAppealSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: parsed.error.issues[0]?.message || 'Invalid appeal data.',
      });
    }

    const doc = await Appeal.create({
      ownerId: req.user.id,
      strikeNumber: parsed.data.strikeNumber,
      explanation: redactPII(parsed.data.explanation),
      evidenceUrl: parsed.data.evidenceUrl,
    });

    await logActivity(
      req.user.id,
      'appeal',
      `Submitted appeal for Strike ${doc.strikeNumber}`,
      'Status: pending review'
    );

    return res.status(201).json({
      appeal: {
        id: String(doc._id),
        strikeNumber: doc.strikeNumber,
        explanation: doc.explanation,
        evidenceUrl: doc.evidenceUrl,
        status: doc.status,
        createdAt: doc.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
