import mongoose from 'mongoose';

const outfitSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    occasion: {
      type: String,
      required: true,
      enum: ['casual', 'college', 'interview', 'wedding-guest', 'temple-visit', 'date', 'festival'],
      index: true,
    },
    price: { type: Number, required: true, min: 100, index: true },
    tags: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    undertone: {
      type: String,
      enum: ['warm', 'cool', 'neutral'],
      default: 'neutral',
      index: true,
    },
    region: {
      type: String,
      enum: ['pan-india', 'south', 'north', 'west', 'east'],
      default: 'pan-india',
    },
    gender: {
      type: String,
      enum: ['women', 'men', 'unisex'],
      default: 'unisex',
    },
    style: { type: String, default: 'modern', trim: true },
    imageUrl: { type: String, default: '' },
  },
  { timestamps: true, versionKey: false }
);

const Outfit = mongoose.model('Outfit', outfitSchema);
export default Outfit;
