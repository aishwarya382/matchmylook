import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/authMiddleware.js';
import { uploadDressImage, validateImageSignature } from '../middleware/uploadMiddleware.js';
import {
  preselectCategories,
  generateCompleteLook,
  regenerateNewPicture,
  changeOneItem,
  generateCompletelyNewLook,
} from '../controllers/stylistController.js';

const router = Router();

const imageGenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Image generation rate limit reached. Please wait a few minutes and try again.',
  },
});

router.use(protect);

router.post(
  '/preselect',
  uploadDressImage,
  validateImageSignature,
  preselectCategories
);

router.post(
  '/generate',
  imageGenLimiter,
  uploadDressImage,
  validateImageSignature,
  generateCompleteLook
);

router.post('/new-picture', imageGenLimiter, regenerateNewPicture);
router.post('/change-item', imageGenLimiter, changeOneItem);
router.post('/new-look', imageGenLimiter, generateCompletelyNewLook);

export default router;
