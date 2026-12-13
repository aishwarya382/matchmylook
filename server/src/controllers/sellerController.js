import Product from '../models/Product.js';

/**
 * GET /api/seller/products
 * List accessory items owned by the signed-in seller (or all for admin).
 */
export const getMyProducts = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { sellerId: req.user._id };
    const products = await Product.find(query)
      .populate('sellerId', 'name storeName email')
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/seller/products
 */
export const createProduct = async (req, res, next) => {
  try {
    const { title, category, colorName, colorHex, price, stylePreference, shopUrl } = req.body;

    const product = await Product.create({
      sellerId: req.user._id,
      title,
      category,
      colorName,
      colorHex: colorHex || '#C49A6C',
      price: Number(price),
      stylePreference: stylePreference || 'western',
      shopUrl: shopUrl || '',
    });

    res.status(201).json({
      success: true,
      message: 'Accessory listed in catalog.',
      product,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/seller/products/:id/stock
 */
export const toggleProductStock = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, sellerId: req.user._id };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product listing not found.',
      });
    }

    product.inStock = !product.inStock;
    await product.save();

    res.json({
      success: true,
      message: product.inStock ? 'Marked in stock.' : 'Marked out of stock.',
      product,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/seller/products/:id
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'admin'
        ? { _id: req.params.id }
        : { _id: req.params.id, sellerId: req.user._id };

    const product = await Product.findOneAndDelete(query);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product listing not found.',
      });
    }

    res.json({
      success: true,
      message: 'Listing deleted.',
    });
  } catch (err) {
    next(err);
  }
};
