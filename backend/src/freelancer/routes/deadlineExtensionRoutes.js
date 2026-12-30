import { Router } from 'express';
import {
  createExtensionRequest,
  getFreelancerExtensions,
  getClientExtensions,
  getExtensionById,
  withdrawExtensionRequest,
  approveExtensionRequest,
  rejectExtensionRequest,
} from '../controllers/deadlineExtensionController.js';

const router = Router();

router.post('/', createExtensionRequest);
router.get('/freelancer', getFreelancerExtensions);
router.get('/client', getClientExtensions);
router.get('/:id', getExtensionById);
router.patch('/:id/withdraw', withdrawExtensionRequest);
router.patch('/:id/approve', approveExtensionRequest);
router.patch('/:id/reject', rejectExtensionRequest);

export default router;
