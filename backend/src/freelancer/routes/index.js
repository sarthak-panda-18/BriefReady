import { Router } from 'express';
import { connectDB } from '../../config/db.js';
import { requireAuth, requireRole } from '../../middleware/requireAuth.js';
import healthRoutes from './healthRoutes.js';
import profileRoutes from './profileRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import projectRoutes from './projectRoutes.js';
import proposalRoutes from './proposalRoutes.js';
import negotiationRoutes from './negotiationRoutes.js';
import agreementRoutes from './agreementRoutes.js';
import workspaceRoutes from './workspaceRoutes.js';
import taskRoutes from './taskRoutes.js';
import milestoneRoutes from './milestoneRoutes.js';
import fileRoutes from './fileRoutes.js';
import submissionRoutes from './submissionRoutes.js';
import aiRoutes from './aiRoutes.js';
import deadlineExtensionRoutes from './deadlineExtensionRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import notificationRoutes from './notificationRoutes.js';

const router = Router();

// Reuse BriefReady's shared MongoDB connection on every request
router.use(async (_req, res, next) => {
  try {
    const conn = await connectDB();
    if (!conn) {
      return res.status(503).json({
        success: false,
        message: 'Database is not configured.',
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
});

/**
 * All Freelancer module endpoints are cleanly namespaced under /api/freelancer/*
 * so they never collide with BriefReady's existing client routes.
 */
router.use('/health', healthRoutes);

// All remaining Freelancer API routes require an authenticated freelancer session
router.use(requireAuth, requireRole('freelancer'));

router.use('/profile', profileRoutes);
router.use('/settings', settingsRoutes);
router.use('/projects', projectRoutes);
router.use('/proposals', proposalRoutes);
router.use('/negotiations', negotiationRoutes);
router.use('/agreements', agreementRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/tasks', taskRoutes);
router.use('/milestones', milestoneRoutes);
router.use('/files', fileRoutes);
router.use('/submissions', submissionRoutes);
router.use('/ai', aiRoutes);
router.use('/deadline-extensions', deadlineExtensionRoutes);
router.use('/reviews', reviewRoutes);
router.use('/notifications', notificationRoutes);

export default router;
