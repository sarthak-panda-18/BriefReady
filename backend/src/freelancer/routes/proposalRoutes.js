import { Router } from 'express';
import {
  submitProposal,
  getFreelancerProposals,
  getProposalById,
  withdrawProposal,
} from '../controllers/proposalController.js';

const router = Router();

router.post('/', submitProposal);
router.get('/freelancer/:freelancerId', getFreelancerProposals);
router.get('/:proposalId', getProposalById);
router.patch('/:proposalId/withdraw', withdrawProposal);

export default router;
