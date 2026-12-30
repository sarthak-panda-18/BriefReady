import { Router } from 'express';
import { downloadFile } from '../controllers/fileController.js';

const router = Router();

router.get('/:fileId', downloadFile);

export default router;
