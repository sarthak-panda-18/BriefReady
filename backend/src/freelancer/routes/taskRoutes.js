import { Router } from 'express';
import {
  createTask,
  getTasksByWorkspace,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from '../controllers/taskController.js';
import { uploadTaskFile } from '../controllers/fileController.js';
import { uploadSingleFile } from '../services/storageService.js';

const router = Router();

router.post('/', createTask);
router.get('/workspace/:workspaceId', getTasksByWorkspace);
router.get('/:taskId', getTaskById);
router.put('/:taskId', updateTask);
router.patch('/:taskId/status', updateTaskStatus);
router.delete('/:taskId', deleteTask);
router.post('/:taskId/files', uploadSingleFile.single('file'), uploadTaskFile);

export default router;
