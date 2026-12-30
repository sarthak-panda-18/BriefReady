import { Router } from 'express';
import {
  createNegotiation,
  getFreelancerNegotiations,
  getNegotiationById,
  getMessages,
  sendMessage,
  createOffer,
  respondToOffer,
  updateNegotiationStatus,
} from '../controllers/negotiationController.js';
import { createOrReviseAgreement } from '../controllers/agreementController.js';

const router = Router();

router.post('/', createNegotiation);
router.get('/freelancer/:freelancerId', getFreelancerNegotiations);
router.get('/:negotiationId', getNegotiationById);
router.patch('/:negotiationId/status', updateNegotiationStatus);

router.get('/:negotiationId/messages', getMessages);
router.post('/:negotiationId/messages', sendMessage);

router.post('/:negotiationId/offers', createOffer);
router.patch('/:negotiationId/offers/:offerId/respond', respondToOffer);

router.post('/:negotiationId/agreements', createOrReviseAgreement);

export default router;
