import { Router } from 'express';
import {
  createSubmission,
  getSubmissionsByWorkspace,
  getSubmissionById,
  resubmitWork,
} from '../controllers/submissionController.js';

const router = Router();

router.post('/', createSubmission);
router.get('/workspace/:workspaceId', getSubmissionsByWorkspace);
router.get('/:submissionId', getSubmissionById);
router.patch('/:submissionId/resubmit', resubmitWork);

export default router;
