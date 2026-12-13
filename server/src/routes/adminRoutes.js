import { Router } from 'express';
import { body, param } from 'express-validator';
import { getAdminOverview, updateUser, deleteUser } from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', getAdminOverview);

router.patch(
  '/users/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('role')
      .optional()
      .isIn(['customer', 'seller', 'admin'])
      .withMessage('Role must be customer, seller, or admin'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  ],
  handleValidationErrors,
  updateUser
);

router.delete(
  '/users/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  handleValidationErrors,
  deleteUser
);

export default router;
