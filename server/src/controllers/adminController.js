import User from '../models/User.js';
import Look from '../models/Look.js';
import Product from '../models/Product.js';

/**
 * GET /api/admin/overview
 */
export const getAdminOverview = async (req, res, next) => {
  try {
    const [
      totalUsers,
      customersCount,
      sellersCount,
      adminsCount,
      looksCount,
      productsCount,
      users,
      recentLooks,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'seller' }),
      User.countDocuments({ role: 'admin' }),
      Look.countDocuments(),
      Product.countDocuments(),
      User.find().select('-password').sort({ createdAt: -1 }).limit(50).lean(),
      Look.find()
        .populate('userId', 'name email role')
        .sort({ createdAt: -1 })
        .limit(12)
        .lean(),
    ]);

    res.json({
      success: true,
      stats: {
        totalUsers,
        customersCount,
        sellersCount,
        adminsCount,
        looksCount,
        productsCount,
      },
      users,
      recentLooks,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/users/:id
 * Update a user's role or active status.
 */
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role, isActive } = req.body;

    if (id === String(req.user._id) && ((role && role !== 'admin') || isActive === false)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot demote or deactivate your own admin account.',
      });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (role) user.role = role;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    await user.save();

    res.json({
      success: true,
      message: 'User updated.',
      user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/users/:id
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (id === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own admin account.',
      });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.json({
      success: true,
      message: 'User removed.',
    });
  } catch (err) {
    next(err);
  }
};
