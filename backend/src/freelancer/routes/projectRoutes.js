import { Router } from 'express';
import {
  listProjects,
  getProjectById,
  getRecommendedProjects,
} from '../controllers/projectController.js';
import { getProjectDeadline } from '../controllers/deadlineExtensionController.js';

const router = Router();

// Keep static/specific routes BEFORE /:id
router.get('/recommended/:freelancerId', getRecommendedProjects);
router.get('/', listProjects);
router.get('/:id/deadline', getProjectDeadline);
router.get('/:id', getProjectById);

export default router;
