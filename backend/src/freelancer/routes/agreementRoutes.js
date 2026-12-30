import { Router } from 'express';
import {
  getAgreementById,
  approveAgreement,
} from '../controllers/agreementController.js';

const router = Router();

router.get('/:agreementId', getAgreementById);
router.patch('/:agreementId/approve', approveAgreement);

export default router;
