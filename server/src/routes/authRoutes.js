import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { register, login, firebaseAuth, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

router.post(
  '/register',
  authLimiter,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 2, max: 60 })
      .withMessage('Name must be between 2 and 60 characters'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
      .isLength({ min: 6, max: 128 })
      .withMessage('Password must be at least 6 characters'),
    body('role')
      .optional()
      .isIn(['customer', 'seller', 'admin'])
      .withMessage('Role must be customer, seller, or admin'),
    body('storeName')
      .optional({ values: 'falsy' })
      .trim()
      .isLength({ max: 80 })
      .withMessage('Store name cannot exceed 80 characters'),
  ],
  handleValidationErrors,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),
    body('password').notEmpty().withMessage('Password is required'),
    body('role')
      .optional({ values: 'falsy' })
      .isIn(['customer', 'seller', 'admin'])
      .withMessage('Role must be customer, seller, or admin'),
  ],
  handleValidationErrors,
  login
);

router.post(
  '/firebase',
  authLimiter,
  [
    body('idToken').notEmpty().withMessage('Firebase ID token is required'),
    body('role')
      .optional({ values: 'falsy' })
      .isIn(['customer', 'seller', 'admin'])
      .withMessage('Role must be customer, seller, or admin'),
  ],
  handleValidationErrors,
  firebaseAuth
);

router.get('/me', protect, getMe);

export default router;
