import { Router } from 'express';
import {
  submitReview,
  getFreelancerReviewOverview,
  checkReviewEligibility,
  getFreelancerRatingSummary,
  getReviewsForFreelancer,
  getReviewsForClient,
  getReviewsByProject,
} from '../controllers/reviewController.js';

const router = Router();

router.post('/', submitReview);
router.get('/freelancer-overview', getFreelancerReviewOverview);
router.get('/eligibility/:projectId', checkReviewEligibility);
router.get('/summary/freelancer/:freelancerId', getFreelancerRatingSummary);
router.get('/freelancer/:freelancerId', getReviewsForFreelancer);
router.get('/client/:clientId', getReviewsForClient);
router.get('/project/:projectId', getReviewsByProject);

export default router;
