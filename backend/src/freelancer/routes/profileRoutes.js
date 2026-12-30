import { Router } from 'express';
import {
  getProfile,
  createProfile,
  updateProfile,
  deleteProfile,
  uploadProfileAvatar,
  getProfileAvatar,
} from '../controllers/profileController.js';
import { uploadAvatarImage } from '../services/storageService.js';

const router = Router();

router.post('/avatar', uploadAvatarImage.single('avatar'), uploadProfileAvatar);
router.get('/avatar/:filename', getProfileAvatar);
router.get('/', getProfile);
router.post('/', createProfile);
router.put('/', updateProfile);
router.delete('/', deleteProfile);

export default router;
