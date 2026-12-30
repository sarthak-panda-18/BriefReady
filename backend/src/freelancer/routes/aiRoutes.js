import { Router } from 'express';
import {
  getAiStatus,
  analyzeBrief,
  getClarifications,
  estimateEffort,
  generateTasks,
  assistProposal,
  analyzeDeadlineRisk,
  checkScope,
  generateProgressReport,
  projectChat,
} from '../controllers/aiController.js';

const router = Router();

router.get('/status', getAiStatus);
router.post('/analyze-brief', analyzeBrief);
router.post('/clarifications', getClarifications);
router.post('/estimate-effort', estimateEffort);
router.post('/generate-tasks', generateTasks);
router.post('/proposal-assist', assistProposal);
router.post('/deadline-risk', analyzeDeadlineRisk);
router.post('/scope-check', checkScope);
router.post('/progress-report', generateProgressReport);
router.post('/chat', projectChat);

export default router;
