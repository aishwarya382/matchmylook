import mongoose from 'mongoose';
import { PRODUCT_CATEGORIES, STYLE_PREFERENCES } from '../config/constants.js';

const productSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: true,
    },
    colorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: [40, 'Color name cannot exceed 40 characters'],
    },
    colorHex: {
      type: String,
      default: '#C49A6C',
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be zero or positive'],
    },
    stylePreference: {
      type: String,
      enum: STYLE_PREFERENCES,
      default: 'western',
    },
    shopUrl: {
      type: String,
      trim: true,
      default: '',
    },
    inStock: {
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

productSchema.index({ sellerId: 1, createdAt: -1 });

const Product = mongoose.model('Product', productSchema);
export default Product;
