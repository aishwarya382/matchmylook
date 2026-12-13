import Product from '../models/Product.js';

const BUDGET_RANGES = {
  budget: { min: 0, max: 1500 },
  'mid-range': { min: 0, max: 5000 },
  luxury: { min: 0, max: Infinity },
};

const hexToRgb = (hex) => {
  if (typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(cleaned)) return null;
  return {
    r: parseInt(cleaned.slice(0, 2), 16),
    g: parseInt(cleaned.slice(2, 4), 16),
    b: parseInt(cleaned.slice(4, 6), 16),
  };
};

const colorSimilarityScore = (hexA, hexB) => {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return 0;
  const dist = Math.sqrt(
    (rgbA.r - rgbB.r) ** 2 + (rgbA.g - rgbB.g) ** 2 + (rgbA.b - rgbB.b) ** 2
  );
  // Max Euclidean distance in RGB is ~441.67
  return Math.max(0, 1 - dist / 442);
};

const tokenize = (text) => {
  if (typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
};

/**
 * Extract target recommendation objects per product category from the AI's whole outfit output.
 */
const extractCategoryTargets = (recommendations = {}) => {
  const jewelryList = [
    recommendations.jewelry?.earrings,
    recommendations.jewelry?.necklace,
    recommendations.jewelry?.bracelet,
    recommendations.jewelry?.rings,
  ].filter(Boolean);

  return {
    jewelry: jewelryList,
    footwear: recommendations.footwear ? [recommendations.footwear] : [],
    bag: recommendations.bag ? [recommendations.bag] : [],
    belt: recommendations.belt ? [recommendations.belt] : [],
    watch: jewelryList,
    outerwear: recommendations.belt ? [recommendations.belt] : [],
  };
};

/**
 * Score a single available product against the AI's whole outfit output, dress attributes, and user filters.
 */
const scoreProduct = (product, { targetsByCategory, dressAttributes, filters }) => {
  let score = 0;

  // 1. Style preference match (strong signal)
  if (filters?.stylePreference && product.stylePreference === filters.stylePreference) {
    score += 35;
  } else if (
    filters?.stylePreference === 'indo-western' &&
    (product.stylePreference === 'indian' || product.stylePreference === 'western')
  ) {
    score += 18;
  }

  // 2. Budget match
  const budgetRange = BUDGET_RANGES[filters?.budget] || BUDGET_RANGES['mid-range'];
  if (product.price <= budgetRange.max) {
    score += 20;
  } else {
    // Penalize over-budget items proportionally
    score -= Math.min(20, Math.round(((product.price - budgetRange.max) / Math.max(1, budgetRange.max)) * 15));
  }

  // 3. Match against the AI's recommended item(s) for this product's category
  const categoryTargets = targetsByCategory[product.category] || [];
  let bestTargetScore = 0;

  const productTokens = new Set([
    ...tokenize(product.title),
    ...tokenize(product.colorName),
  ]);

  for (const target of categoryTargets) {
    let targetScore = 0;

    // Color hex similarity with AI's recommended color
    if (target.colorHex && product.colorHex) {
      targetScore += Math.round(colorSimilarityScore(product.colorHex, target.colorHex) * 25);
    }

    // Color name match
    if (
      target.color &&
      product.colorName &&
      product.colorName.toLowerCase().includes(target.color.toLowerCase())
    ) {
      targetScore += 12;
    }

    // Keyword overlap with AI's item, searchQuery, and styleNote
    const targetTokens = new Set([
      ...tokenize(target.item),
      ...tokenize(target.searchQuery),
      ...tokenize(target.styleNote),
    ]);

    let overlap = 0;
    for (const token of productTokens) {
      if (targetTokens.has(token)) overlap += 1;
    }
    targetScore += Math.min(20, overlap * 5);

    if (targetScore > bestTargetScore) {
      bestTargetScore = targetScore;
    }
  }

  score += bestTargetScore;

  // 4. Fallback/bonus: color harmony with the dress itself
  if (dressAttributes?.primaryColorHex && product.colorHex) {
    score += Math.round(colorSimilarityScore(product.colorHex, dressAttributes.primaryColorHex) * 8);
  }

  return score;
};

/**
 * Filter in-stock products at the backend, score them against the whole AI outfit output,
 * and return both the single best outfit (one best product per category) and ranked available products.
 */
export const matchAvailableProducts = async ({
  dressAttributes = {},
  recommendations = {},
  filters = {},
}) => {
  // Always filter to in-stock products at the database level
  const baseQuery = { inStock: true };

  // Prefer stylePreference at DB level if available, but fall back to all in-stock if none match
  let products = [];
  if (filters?.stylePreference) {
    products = await Product.find({
      ...baseQuery,
      stylePreference: filters.stylePreference,
    }).lean();
  }

  if (products.length === 0) {
    products = await Product.find(baseQuery).lean();
  }

  if (products.length === 0) {
    return {
      bestOutfit: {},
      availableProducts: [],
    };
  }

  const targetsByCategory = extractCategoryTargets(recommendations);

  const scored = products
    .map((product) => ({
      ...product,
      matchScore: scoreProduct(product, {
        targetsByCategory,
        dressAttributes,
        filters,
      }),
    }))
    .sort((a, b) => b.matchScore - a.matchScore);

  // Pick the single best product per category to form a complete suggested outfit
  const bestOutfit = {};
  for (const item of scored) {
    if (!bestOutfit[item.category]) {
      bestOutfit[item.category] = item;
    }
  }

  return {
    bestOutfit,
    availableProducts: scored.slice(0, 12),
  };
};
