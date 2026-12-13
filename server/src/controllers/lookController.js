import Look from '../models/Look.js';
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured,
} from '../config/cloudinary.js';
import {
  analyzeDressImage,
  recommendAccessories,
  isAiConfigured,
} from '../services/aiService.js';
import { matchAvailableProducts } from '../services/productMatchService.js';

const normalizeFilters = (source = {}) => {
  const validBudgets = new Set(['budget', 'mid-range', 'luxury']);
  const validGenders = new Set(['women', 'men', 'unisex']);
  const validStyles = new Set(['western', 'indian', 'indo-western']);

  return {
    budget: validBudgets.has(source.budget) ? source.budget : 'mid-range',
    gender: validGenders.has(source.gender) ? source.gender : 'women',
    stylePreference: validStyles.has(source.stylePreference) ? source.stylePreference : 'western',
  };
};

/**
 * POST /api/looks/analyze
 * Upload dress photo -> Cloudinary -> Vision AI -> Accessory AI -> Save Look
 */
export const analyzeLook = async (req, res, next) => {
  let uploadedPublicId = '';

  try {
    if (!isCloudinaryConfigured() || !isAiConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'Image upload/AI service not configured. Add valid CLOUDINARY_* and AI_API_KEY credentials to server/.env.',
      });
    }

    const filters = normalizeFilters(req.body);
    const requestedOccasion = req.body.occasion?.trim()?.toLowerCase() || '';
    const shouldSave = req.body.save !== 'false' && req.body.save !== false;

    // 1. Upload image to Cloudinary and run Vision analysis in parallel
    const [uploadResult, dressAttributes] = await Promise.all([
      uploadBufferToCloudinary(req.file.buffer, req.file.mimetype).then((res) => {
        uploadedPublicId = res.publicId;
        return res;
      }),
      analyzeDressImage({
        imageBuffer: req.file.buffer,
        mimeType: req.file.mimetype,
      }),
    ]);
    const occasion = requestedOccasion || dressAttributes.styleOccasion || 'casual';

    // 2. Generate tailored accessory recommendations from the dress attributes JSON
    const recommendations = await recommendAccessories({
      dressAttributes,
      occasion,
      filters,
    });

    // 3. Persist the Look document for the authenticated user
    const look = await Look.create({
      userId: req.user._id,
      imageUrl: uploadResult.url,
      cloudinaryPublicId: uploadResult.publicId,
      dressAttributes,
      recommendations,
      occasion,
      filters,
      isSaved: shouldSave,
    });

    const matchedProducts = await matchAvailableProducts({
      dressAttributes,
      recommendations,
      filters,
    });

    res.status(201).json({
      success: true,
      message: 'Dress analyzed and accessories matched.',
      look: {
        ...look.toObject(),
        matchedProducts,
      },
    });
  } catch (err) {
    if (uploadedPublicId) {
      await deleteFromCloudinary(uploadedPublicId);
    }
    next(err);
  }
};

/**
 * GET /api/looks
 * Fetch the authenticated user's looks (supports ?occasion= & ?saved=true)
 */
export const getLooks = async (req, res, next) => {
  try {
    const query = { userId: req.user._id };

    if (req.query.occasion && req.query.occasion !== 'all') {
      query.occasion = req.query.occasion.trim().toLowerCase();
    }

    if (req.query.saved === 'true') {
      query.isSaved = true;
    }

    const looks = await Look.find(query).sort({ createdAt: -1 }).lean();

    res.json({
      success: true,
      count: looks.length,
      looks,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/looks/:id
 */
export const getLookById = async (req, res, next) => {
  try {
    const look = await Look.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!look) {
      return res.status(404).json({
        success: false,
        message: 'Look not found.',
      });
    }

    const matchedProducts = await matchAvailableProducts({
      dressAttributes: look.dressAttributes,
      recommendations: look.recommendations,
      filters: look.filters,
    });

    res.json({
      success: true,
      look: {
        ...look.toObject(),
        matchedProducts,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/looks/:id/regenerate
 * Re-run accessory recommendations for an existing look with a new occasion or filters
 */
export const regenerateLook = async (req, res, next) => {
  try {
    if (!isAiConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'Image upload/AI service not configured. Add a valid AI_API_KEY to server/.env.',
      });
    }

    const look = await Look.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!look) {
      return res.status(404).json({
        success: false,
        message: 'Look not found.',
      });
    }

    const occasion = req.body.occasion?.trim()?.toLowerCase() || look.occasion;
    const filters = normalizeFilters({
      budget: req.body.budget || look.filters?.budget,
      gender: req.body.gender || look.filters?.gender,
      stylePreference: req.body.stylePreference || look.filters?.stylePreference,
    });

    const recommendations = await recommendAccessories({
      dressAttributes: look.dressAttributes,
      occasion,
      filters,
    });

    look.occasion = occasion;
    look.filters = filters;
    look.recommendations = recommendations;
    await look.save();

    const matchedProducts = await matchAvailableProducts({
      dressAttributes: look.dressAttributes,
      recommendations,
      filters,
    });

    res.json({
      success: true,
      message: `Recommendations regenerated for ${occasion}.`,
      look: {
        ...look.toObject(),
        matchedProducts,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/looks/:id/save
 * Save or unsave a look in the user's gallery
 */
export const toggleSaveLook = async (req, res, next) => {
  try {
    const look = await Look.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!look) {
      return res.status(404).json({
        success: false,
        message: 'Look not found.',
      });
    }

    look.isSaved =
      typeof req.body.isSaved === 'boolean' ? req.body.isSaved : !look.isSaved;
    await look.save();

    res.json({
      success: true,
      message: look.isSaved ? 'Look saved to My Looks.' : 'Look removed from saved gallery.',
      look,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/looks/:id
 */
export const deleteLook = async (req, res, next) => {
  try {
    const look = await Look.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!look) {
      return res.status(404).json({
        success: false,
        message: 'Look not found.',
      });
    }

    if (look.cloudinaryPublicId) {
      await deleteFromCloudinary(look.cloudinaryPublicId);
    }

    res.json({
      success: true,
      message: 'Look deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};
