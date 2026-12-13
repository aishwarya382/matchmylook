import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js';

const signToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured on the server.');
  }
  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || 'customer',
  storeName: user.storeName || '',
  isActive: user.isActive !== false,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/register
 * Supports customer and seller signups directly; admin signup requires ADMIN_INVITE_CODE if configured.
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'customer', storeName = '', adminCode = '' } = req.body;
    const requestedRole = String(role).toLowerCase();

    if (requestedRole === 'admin') {
      const configuredCode = process.env.ADMIN_INVITE_CODE?.trim();
      if (!configuredCode || adminCode !== configuredCode) {
        return res.status(403).json({
          success: false,
          message:
            'Admin registration requires a valid invite code or provisioning by an existing administrator.',
        });
      }
    } else if (!['customer', 'seller'].includes(requestedRole)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be customer, seller, or admin.',
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: requestedRole,
      storeName: requestedRole === 'seller' ? storeName.trim() : '',
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: `${requestedRole.charAt(0).toUpperCase() + requestedRole.slice(1)} account created.`,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 * Accepts optional `role` to enforce role-specific portal sign-in.
 */
export const login = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact an administrator.',
      });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as ${user.role}, not ${role}. Switch portal tab to sign in.`,
      });
    }

    const token = signToken(user);

    res.json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/firebase
 * Verify Firebase ID token, find or create MongoDB user, and issue app JWT.
 */
export const firebaseAuth = async (req, res, next) => {
  try {
    const { idToken, role = 'customer', storeName = '' } = req.body;
    const decoded = await verifyFirebaseIdToken(idToken);

    const email = decoded.email?.toLowerCase();
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Firebase account does not have an email address.',
      });
    }

    let user = await User.findOne({ $or: [{ firebaseUid: decoded.uid }, { email }] });

    if (user) {
      if (user.isActive === false) {
        return res.status(403).json({
          success: false,
          message: 'Account is deactivated. Please contact an administrator.',
        });
      }
      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid;
        await user.save();
      }
      if (role && user.role !== role) {
        return res.status(403).json({
          success: false,
          message: `This account is registered as ${user.role}, not ${role}.`,
        });
      }
    } else {
      const safeRole = role === 'seller' ? 'seller' : 'customer';
      user = await User.create({
        name: decoded.name || email.split('@')[0],
        email,
        firebaseUid: decoded.uid,
        role: safeRole,
        storeName: safeRole === 'seller' ? storeName.trim() : '',
      });
    }

    const token = signToken(user);
    res.json({
      success: true,
      message: 'Signed in with Firebase.',
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: formatUser(req.user),
  });
};
