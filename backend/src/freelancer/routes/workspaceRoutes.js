import { Router } from 'express';
import {
  createWorkspace,
  getFreelancerWorkspaces,
  getWorkspaceById,
} from '../controllers/workspaceController.js';
import { uploadWorkspaceFile } from '../controllers/fileController.js';
import { uploadSingleFile } from '../services/storageService.js';

const router = Router();

router.post('/', createWorkspace);
router.get('/freelancer/:freelancerId', getFreelancerWorkspaces);
router.get('/:workspaceId', getWorkspaceById);
router.post('/:workspaceId/files', uploadSingleFile.single('file'), uploadWorkspaceFile);

export default router;
