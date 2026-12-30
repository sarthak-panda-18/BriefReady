import { Router } from 'express';
import {
  createMilestone,
  getMilestonesByWorkspace,
  updateMilestone,
  updateMilestoneStatus,
} from '../controllers/milestoneController.js';

const router = Router();

router.post('/', createMilestone);
router.get('/workspace/:workspaceId', getMilestonesByWorkspace);
router.put('/:milestoneId', updateMilestone);
router.patch('/:milestoneId/status', updateMilestoneStatus);

export default router;
