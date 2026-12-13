import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import {
  generateMatch,
  regenerateMatchImage,
  saveMatchToWardrobe,
} from '../controllers/matchController.js';

const router = express.Router();

router.post('/generate', protect, uploadSingleImage, generateMatch);
router.post('/regenerate-image', protect, regenerateMatchImage);
router.post('/save', protect, saveMatchToWardrobe);

export default router;
