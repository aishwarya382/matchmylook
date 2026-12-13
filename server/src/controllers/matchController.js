import Look from '../models/Look.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { generateMatchLook, generateOutfitImage } from '../services/matchService.js';

export const generateMatch = async (req, res, next) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a clothing photo.',
      });
    }

    const { occasion, style, gender, budgetInr } = req.body;
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, req.file.mimetype);

    const result = await generateMatchLook({
      imageBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      occasion,
      style,
      gender,
      budgetInr: Number(budgetInr) || 3000,
    });

    res.status(200).json({
      success: true,
      uploadedImageUrl: uploaded.url,
      ...result,
    });
  } catch (err) {
    next(err);
  }
};

export const regenerateMatchImage = async (req, res, next) => {
  try {
    const { image_prompt: imagePrompt } = req.body;
    if (!imagePrompt || typeof imagePrompt !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'image_prompt is required to regenerate.',
      });
    }

    const generatedImageUrl = await generateOutfitImage(imagePrompt);
    res.status(200).json({
      success: true,
      generatedImageUrl,
      imageError: generatedImageUrl ? null : "We couldn't create the image this time. Try again.",
    });
  } catch (err) {
    next(err);
  }
};

export const saveMatchToWardrobe = async (req, res, next) => {
  try {
    const {
      uploadedImageUrl,
      generatedImageUrl,
      detected_item: detectedItem,
      best_picks: bestPicks,
      color_palette: colorPalette,
      occasion,
      budgetInr,
    } = req.body;

    if (!uploadedImageUrl && !generatedImageUrl) {
      return res.status(400).json({
        success: false,
        message: 'An outfit image URL is required to save.',
      });
    }

    const dummyItem = {
      item: '-',
      colorName: '-',
      colorHex: '#000000',
      whyItWorks: '-',
    };

    const look = await Look.create({
      userId: req.user._id,
      imageUrl: generatedImageUrl || uploadedImageUrl,
      generatedImageUrl: generatedImageUrl || '',
      detectedItem: detectedItem || null,
      bestPicks: bestPicks || null,
      colorPalette: Array.isArray(colorPalette) ? colorPalette : [],
      occasion: occasion || 'casual',
      budgetInr: Number(budgetInr) || 0,
      recommendations: {
        jewelry: {
          earrings: dummyItem,
          necklace: dummyItem,
          bracelet: dummyItem,
          rings: dummyItem,
        },
        footwear: dummyItem,
        bag: dummyItem,
        belt: dummyItem,
        hairAccessories: dummyItem,
        makeup: dummyItem,
      },
    });

    res.status(201).json({
      success: true,
      look,
    });
  } catch (err) {
    next(err);
  }
};
