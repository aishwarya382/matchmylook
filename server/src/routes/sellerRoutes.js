import { Router } from 'express';
import { body, param } from 'express-validator';
import { PRODUCT_CATEGORIES, STYLE_PREFERENCES } from '../config/constants.js';
import {
  getMyProducts,
  createProduct,
  toggleProductStock,
  deleteProduct,
} from '../controllers/sellerController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('seller', 'admin'));

router.get('/products', getMyProducts);

router.post(
  '/products',
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 100 }),
    body('category')
      .isIn(PRODUCT_CATEGORIES)
      .withMessage('Invalid accessory category'),
    body('colorName').trim().notEmpty().withMessage('Color name is required').isLength({ max: 40 }),
    body('colorHex')
      .optional({ values: 'falsy' })
      .matches(/^#[0-9A-Fa-f]{6}$/)
      .withMessage('Color hex must be a 6-digit hex code like #C49A6C'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a valid non-negative number'),
    body('stylePreference')
      .optional({ values: 'falsy' })
      .isIn(STYLE_PREFERENCES)
      .withMessage('Invalid style preference'),
    body('shopUrl')
      .optional({ values: 'falsy' })
      .trim()
      .isURL({ protocols: ['http', 'https'], require_protocol: true })
      .withMessage('Shop URL must be a valid http(s) link'),
  ],
  handleValidationErrors,
  createProduct
);

router.patch(
  '/products/:id/stock',
  [param('id').isMongoId().withMessage('Invalid product ID')],
  handleValidationErrors,
  toggleProductStock
);

router.delete(
  '/products/:id',
  [param('id').isMongoId().withMessage('Invalid product ID')],
  handleValidationErrors,
  deleteProduct
);

export default router;
