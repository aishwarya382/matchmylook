import { Router } from 'express';
import { body, param } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  analyzeLook,
  saveCompleteLook,
  getLooks,
  getLookById,
  regenerateLook,
  toggleSaveLook,
  deleteLook,
} from '../controllers/lookController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  uploadDressImage,
  validateImageSignature,
} from '../middleware/uploadMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'AI styling rate limit reached. Please wait a few minutes and try again.',
  },
});

const lookFilterValidators = [
  body('occasion')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 40 })
    .withMessage('Occasion must be 40 characters or less'),
  body('budget')
    .optional({ values: 'falsy' })
    .isIn(['budget', 'mid-range', 'luxury'])
    .withMessage('Budget must be budget, mid-range, or luxury'),
  body('gender')
    .optional({ values: 'falsy' })
    .isIn(['women', 'men', 'unisex'])
    .withMessage('Gender must be women, men, or unisex'),
  body('stylePreference')
    .optional({ values: 'falsy' })
    .isIn(['western', 'indian', 'indo-western'])
    .withMessage('Style preference must be western, indian, or indo-western'),
];

router.use(protect);

router.post(
  '/analyze',
  aiLimiter,
  uploadDressImage,
  validateImageSignature,
  lookFilterValidators,
  handleValidationErrors,
  analyzeLook
);

router.post(
  '/save-complete',
  uploadDressImage,
  validateImageSignature,
  saveCompleteLook
);

router.get('/', getLooks);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid look ID')],
  handleValidationErrors,
  getLookById
);

router.post(
  '/:id/regenerate',
  aiLimiter,
  [
    param('id').isMongoId().withMessage('Invalid look ID'),
    ...lookFilterValidators,
  ],
  handleValidationErrors,
  regenerateLook
);

router.patch(
  '/:id/save',
  [
    param('id').isMongoId().withMessage('Invalid look ID'),
    body('isSaved').optional().isBoolean().withMessage('isSaved must be a boolean'),
  ],
  handleValidationErrors,
  toggleSaveLook
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid look ID')],
  handleValidationErrors,
  deleteLook
);

export default router;
