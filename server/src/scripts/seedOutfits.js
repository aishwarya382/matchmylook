import 'dotenv/config';
import mongoose from 'mongoose';
import Outfit from '../models/Outfit.js';

const OCCASIONS = ['casual', 'college', 'interview', 'wedding-guest', 'temple-visit', 'date', 'festival'];
const UNDERTONES = ['warm', 'cool', 'neutral'];
const REGIONS = ['pan-india', 'south', 'north', 'west', 'east'];
const GENDERS = ['women', 'men', 'unisex'];

const SAMPLE_TITLES = [
  'Linen Kurta & Chinos',
  'Structured Blazer & Trousers',
  'Kanjivaram Silk Saree',
  'Cotton Midi Dress',
  'Oversized Denim & Tee',
  'Embroidered Anarkali Set',
  'Bandhgala Jacket & Kurta',
  'Pleated Skirt & Silk Blouse',
  'Chikankari Kurta & Palazzo',
  'Tailored Shirt & Loafers',
  'Handloom Dhoti & Angavastram',
  'Wrap Dress & Block Heels',
  'Nehru Jacket & Trouser Set',
  'Festive Lehenga Choli',
];

const COLOR_SETS = [
  ['Navy', 'Ivory'],
  ['Maroon', 'Gold'],
  ['Olive', 'Beige'],
  ['Emerald', 'Cream'],
  ['Terracotta', 'Sand'],
  ['Charcoal', 'White'],
  ['Mustard', 'Brown'],
];

const buildOutfits = () => {
  const outfits = [];
  for (let i = 0; i < 42; i += 1) {
    const occasion = OCCASIONS[i % OCCASIONS.length];
    const undertone = UNDERTONES[i % UNDERTONES.length];
    const region = REGIONS[i % REGIONS.length];
    const gender = GENDERS[i % GENDERS.length];
    const price = 450 + ((i * 350) % 4800);
    outfits.push({
      title: `${SAMPLE_TITLES[i % SAMPLE_TITLES.length]} #${i + 1}`,
      occasion,
      price,
      tags: [occasion, undertone, region],
      colors: COLOR_SETS[i % COLOR_SETS.length],
      undertone,
      region,
      gender,
      style: occasion === 'temple-visit' || occasion === 'festival' ? 'indian' : 'indo-western',
    });
  }
  return outfits;
};

const runSeed = async () => {
  const uri = process.env.MONGO_URI?.trim() || 'mongodb://127.0.0.1:27017/matchmylook';
  await mongoose.connect(uri);
  await Outfit.deleteMany({});
  const inserted = await Outfit.insertMany(buildOutfits());
  console.log(`Seeded ${inserted.length} outfits.`);
  await mongoose.disconnect();
};

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
