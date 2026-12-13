import mongoose from 'mongoose';
import { BUDGET_TIERS, GENDER_OPTIONS, STYLE_PREFERENCES } from '../config/constants.js';

const recommendationItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true, trim: true },
    colorName: { type: String, required: true, trim: true },
    colorHex: { type: String, required: true, trim: true },
    material: { type: String, default: '', trim: true },
    whyItWorks: { type: String, required: true, trim: true },
    shopQuery: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '', trim: true },
    shopLinks: {
      type: [
        {
          label: { type: String, required: true },
          url: { type: String, required: true },
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const lookSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    dressAttributes: {
      colors: {
        type: [
          {
            name: { type: String, required: true },
            hex: { type: String, required: true },
          },
        ],
        default: [],
      },
      pattern: { type: String, default: 'solid' },
      neckline: { type: String, default: 'unknown' },
      sleeve: { type: String, default: 'unknown' },
      length: { type: String, default: 'unknown' },
      fabric: { type: String, default: 'unknown' },
      styleOccasion: { type: String, default: 'casual' },
      summary: { type: String, default: '' },
    },
    recommendations: {
      jewelry: {
        earrings: { type: recommendationItemSchema, required: true },
        necklace: { type: recommendationItemSchema, required: true },
        bracelet: { type: recommendationItemSchema, required: true },
        rings: { type: recommendationItemSchema, required: true },
      },
      footwear: { type: recommendationItemSchema, required: true },
      bag: { type: recommendationItemSchema, required: true },
      belt: { type: recommendationItemSchema, required: true },
      hairAccessories: { type: recommendationItemSchema, required: true },
      makeup: { type: recommendationItemSchema, required: true },
      overallStylingNote: { type: String, default: '' },
    },
    occasion: {
      type: String,
      required: true,
      trim: true,
      default: 'casual',
    },
    filters: {
      budget: {
        type: String,
        enum: BUDGET_TIERS,
        default: 'mid-range',
      },
      gender: {
        type: String,
        enum: GENDER_OPTIONS,
        default: 'women',
      },
      stylePreference: {
        type: String,
        enum: STYLE_PREFERENCES,
        default: 'western',
      },
    },
    generatedImageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    detectedItem: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    bestPicks: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    colorPalette: {
      type: [
        {
          name: { type: String, required: true },
          hex: { type: String, required: true },
        },
      ],
      default: [],
    },
    budgetInr: {
      type: Number,
      default: 0,
    },
    isSaved: {
      type: Boolean,
      default: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

lookSchema.index({ userId: 1, createdAt: -1 });

const Look = mongoose.model('Look', lookSchema);
export default Look;
