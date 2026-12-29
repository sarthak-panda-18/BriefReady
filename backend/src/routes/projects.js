import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Project } from '../models/Project.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { checkOrigin } from '../middleware/checkOrigin.js';
import { redactPII } from '../services/redact.js';
import {
  createProjectSchema,
  updateProjectSchema,
} from '../validators/projectSchema.js';

const router = Router();

router.use(checkOrigin);
router.use(requireAuth);

// Ensure MongoDB is connected on every request (needed for Vercel serverless).
router.use(async (req, res, next) => {
  try {
    const conn = await connectDB();
    if (!conn) {
      return res.status(503).json({
        ok: false,
        error: 'Database is not configured.',
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

function formatProject(doc) {
  return {
    id: String(doc._id),
    title: doc.title,
    originalText: doc.originalText,
    points: doc.points || [],
    brief: doc.brief || {},
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// POST /api/projects — create a project for the logged-in user
router.post('/', async (req, res, next) => {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        ok: false,
        error: firstIssue?.message || 'Invalid project data.',
      });
    }

    const { title, originalText, points, brief } = parsed.data;
    const redactedText = redactPII(originalText);

    const project = await Project.create({
      ownerId: req.user.id,
      title,
      originalText: redactedText,
      points,
      brief,
    });

    return res.status(201).json({
      project: formatProject(project),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/projects — list only projects belonging to the logged-in user
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ ownerId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      projects: projects.map(formatProject),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/projects/:id — open one project
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    const project = await Project.findOne({
      _id: id,
      ownerId: req.user.id,
    }).lean();

    if (!project) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    return res.status(200).json({
      project: formatProject(project),
    });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/projects/:id — edit whitelisted fields (title, points, brief)
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    const parsed = updateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        ok: false,
        error: firstIssue?.message || 'Invalid update data.',
      });
    }

    const updates = {};
    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.points !== undefined) updates.points = parsed.data.points;
    if (parsed.data.brief !== undefined) updates.brief = parsed.data.brief;

    const project = await Project.findOneAndUpdate(
      { _id: id, ownerId: req.user.id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).lean();

    if (!project) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    return res.status(200).json({
      project: formatProject(project),
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/projects/:id — delete one project
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    const deleted = await Project.findOneAndDelete({
      _id: id,
      ownerId: req.user.id,
    }).lean();

    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Project not found.' });
    }

    return res.status(200).json({
      ok: true,
      id: String(deleted._id),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
