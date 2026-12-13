import { getProductProvider } from '../services/productProvider.js';
import {
  ALL_CATEGORIES,
  analyzeDressWithGemini,
  generateTryOnImage,
  optimizeLookForBudget,
  rankCandidatesWithGemini,
} from '../services/stylistService.js';

const writeNdjson = (res, payload) => {
  res.write(`${JSON.stringify(payload)}\n`);
};

const parseCategories = (raw) => {
  if (Array.isArray(raw)) return raw.filter((c) => ALL_CATEGORIES.includes(c));
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((c) => ALL_CATEGORIES.includes(c));
    } catch {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter((c) => ALL_CATEGORIES.includes(c));
    }
  }
  return ['lipstick', 'earrings', 'necklace', 'bangles', 'footwear'];
};

export const preselectCategories = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a dress photo.' });
    }
    const imageBase64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;
    const occasion = req.body.occasion || '';
    const budgetInr = Math.max(200, Number(req.body.budgetInr) || 2000);

    const analysis = await analyzeDressWithGemini({
      imageBase64,
      mimeType,
      occasion,
      budgetInr,
      selectedCategories: ALL_CATEGORIES,
    });

    const preselected = (analysis.preselectedCategories || []).filter((c) =>
      ALL_CATEGORIES.includes(c)
    );

    return res.json({
      success: true,
      dressAnalysis: analysis,
      preselectedCategories:
        preselected.length > 0 ? preselected : ['lipstick', 'earrings', 'necklace', 'footwear'],
    });
  } catch (err) {
    return next(err);
  }
};

export const generateCompleteLook = async (req, res) => {
  res.setHeader('Content-Type', 'application/x-ndjson');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    if (!req.file) {
      writeNdjson(res, { type: 'error', message: 'Please upload a dress photo.' });
      return res.end();
    }

    const imageBase64 = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype;
    const budgetInr = Math.max(100, Number(req.body.budgetInr) || 2000);
    const occasion = (req.body.occasion || '').trim();
    const selectedCategories = parseCategories(req.body.categories);

    if (selectedCategories.length === 0) {
      writeNdjson(res, { type: 'error', message: 'Select at least one category.' });
      return res.end();
    }

    // Step 1: Analyze dress
    writeNdjson(res, {
      type: 'progress',
      step: 'analyzing_dress',
      message: 'Analyzing your dress...',
    });

    const dressAnalysis = await analyzeDressWithGemini({
      imageBase64,
      mimeType,
      occasion,
      budgetInr,
      selectedCategories,
    });

    writeNdjson(res, { type: 'analysis', dressAnalysis });

    // Step 2: Find real products
    writeNdjson(res, {
      type: 'progress',
      step: 'finding_products',
      message: 'Finding real products from Indian stores...',
    });

    const provider = getProductProvider();
    const plansByCat = new Map(
      (dressAnalysis.categoryPlans || []).map((p) => [p.category, p])
    );

    const candidatesByCategory = {};
    await Promise.all(
      selectedCategories.map(async (cat) => {
        const plan = plansByCat.get(cat);
        const query =
          plan?.searchQuery ||
          `${dressAnalysis.mainColor?.name || ''} ${cat.replace('_', ' ')} ${
            dressAnalysis.style || 'indian'
          }`.trim();
        const share = Number(plan?.budgetShare) || 1 / selectedCategories.length;
        const maxPriceInr = Math.max(150, Math.round(budgetInr * share * 1.4));

        let rawCandidates = await provider.searchProducts({
          query,
          category: cat,
          maxPriceInr,
          limit: 8,
        });

        if (rawCandidates.length === 0) {
          rawCandidates = await provider.searchProducts({
            query: `${cat.replace('_', ' ')} women`,
            category: cat,
            maxPriceInr: budgetInr,
            limit: 8,
          });
        }

        candidatesByCategory[cat] = await rankCandidatesWithGemini({
          dressAnalysis,
          category: cat,
          candidates: rawCandidates,
        });
      })
    );

    // Step 3: Enforce budget in backend code
    writeNdjson(res, {
      type: 'progress',
      step: 'building_look',
      message: `Building your complete look within ₹${budgetInr}...`,
    });

    const optimized = optimizeLookForBudget({
      candidatesByCategory,
      selectedCategories,
      budgetInr,
    });

    if (!optimized.ok) {
      writeNdjson(res, {
        type: 'budget_error',
        ...optimized,
      });
      return res.end();
    }

    writeNdjson(res, {
      type: 'look_ready',
      look: {
        items: optimized.items,
        totalSpent: optimized.totalSpent,
        remainingBudget: optimized.remainingBudget,
        budgetInr,
        selectedCategories,
        occasion: occasion || dressAnalysis.suitableOccasion || 'casual',
        dressAnalysis,
      },
    });

    // Step 4: Generate try-on image
    writeNdjson(res, {
      type: 'progress',
      step: 'creating_image',
      message: 'Creating your AI try-on image...',
    });

    const tryOn = await generateTryOnImage({
      dressImageBase64: imageBase64,
      dressMimeType: mimeType,
      hasPerson: Boolean(dressAnalysis.hasPerson),
      selectedItems: optimized.items,
      dressAnalysis,
    });

    writeNdjson(res, {
      type: 'image_ready',
      tryOnImage: {
        dataUrl: `data:${tryOn.mimeType};base64,${tryOn.base64}`,
        isModelPreview: tryOn.isModelPreview,
      },
    });

    writeNdjson(res, { type: 'done' });
    return res.end();
  } catch (err) {
    writeNdjson(res, {
      type: 'error',
      message: err.message || 'Failed to generate complete look.',
    });
    return res.end();
  }
};

export const regenerateNewPicture = async (req, res, next) => {
  try {
    const {
      dressImageBase64,
      dressMimeType = 'image/jpeg',
      hasPerson = false,
      selectedItems,
      dressAnalysis,
      poseVariation = 'Use a fresh natural pose, warm editorial studio lighting, and a clean soft-focus background.',
    } = req.body;

    if (!dressImageBase64 || !selectedItems || !dressAnalysis) {
      return res.status(400).json({ success: false, message: 'Missing required look data.' });
    }

    const tryOn = await generateTryOnImage({
      dressImageBase64,
      dressMimeType,
      hasPerson: Boolean(hasPerson),
      selectedItems,
      dressAnalysis,
      poseVariation,
    });

    return res.json({
      success: true,
      tryOnImage: {
        dataUrl: `data:${tryOn.mimeType};base64,${tryOn.base64}`,
        isModelPreview: tryOn.isModelPreview,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const changeOneItem = async (req, res, next) => {
  try {
    const {
      categoryToChange,
      excludedIds = [],
      currentItems,
      selectedCategories,
      budgetInr,
      dressAnalysis,
      dressImageBase64,
      dressMimeType = 'image/jpeg',
      hasPerson = false,
    } = req.body;

    if (!categoryToChange || !currentItems || !dressAnalysis || !budgetInr) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const otherSpent = Object.entries(currentItems)
      .filter(([cat]) => cat !== categoryToChange)
      .reduce((sum, [, item]) => sum + (item?.totalPrice || 0), 0);

    const maxForCategory = Math.max(0, Number(budgetInr) - otherSpent);
    const provider = getProductProvider();
    const plan = (dressAnalysis.categoryPlans || []).find((p) => p.category === categoryToChange);
    const query =
      plan?.searchQuery ||
      `${dressAnalysis.mainColor?.name || ''} ${categoryToChange.replace('_', ' ')} ${
        dressAnalysis.style || 'indian'
      }`.trim();

    const rawCandidates = await provider.searchProducts({
      query,
      category: categoryToChange,
      maxPriceInr: maxForCategory,
      limit: 10,
    });

    const excludedSet = new Set(excludedIds);
    const filtered = rawCandidates.filter(
      (c) => !excludedSet.has(c.id) && c.totalPrice <= maxForCategory
    );

    if (filtered.length === 0) {
      return res.status(422).json({
        success: false,
        message: `No alternative ${categoryToChange.replace('_', ' ')} found within your remaining ₹${maxForCategory} budget.`,
      });
    }

    const ranked = await rankCandidatesWithGemini({
      dressAnalysis,
      category: categoryToChange,
      candidates: filtered,
    });
    ranked.sort((a, b) => b.matchScore - a.matchScore || a.totalPrice - b.totalPrice);

    const newItem = ranked[0];
    const updatedItems = { ...currentItems, [categoryToChange]: newItem };
    const totalSpent = (selectedCategories || Object.keys(updatedItems)).reduce(
      (sum, cat) => sum + (updatedItems[cat]?.totalPrice || 0),
      0
    );

    const tryOn = await generateTryOnImage({
      dressImageBase64,
      dressMimeType,
      hasPerson: Boolean(hasPerson),
      selectedItems: updatedItems,
      dressAnalysis,
    });

    return res.json({
      success: true,
      items: updatedItems,
      totalSpent,
      remainingBudget: Math.max(0, Number(budgetInr) - totalSpent),
      tryOnImage: {
        dataUrl: `data:${tryOn.mimeType};base64,${tryOn.base64}`,
        isModelPreview: tryOn.isModelPreview,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const generateCompletelyNewLook = async (req, res, next) => {
  try {
    const {
      excludedIds = [],
      selectedCategories,
      budgetInr,
      dressAnalysis,
      dressImageBase64,
      dressMimeType = 'image/jpeg',
      hasPerson = false,
    } = req.body;

    if (!selectedCategories?.length || !budgetInr || !dressAnalysis || !dressImageBase64) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const provider = getProductProvider();
    const excludedSet = new Set(excludedIds);
    const plansByCat = new Map(
      (dressAnalysis.categoryPlans || []).map((p) => [p.category, p])
    );

    const candidatesByCategory = {};
    await Promise.all(
      selectedCategories.map(async (cat) => {
        const plan = plansByCat.get(cat);
        const query =
          plan?.searchQuery ||
          `${dressAnalysis.mainColor?.name || ''} ${cat.replace('_', ' ')} ${
            dressAnalysis.style || 'indian'
          }`.trim();

        const raw = await provider.searchProducts({
          query,
          category: cat,
          maxPriceInr: budgetInr,
          limit: 12,
        });
        const filtered = raw.filter((c) => !excludedSet.has(c.id));
        candidatesByCategory[cat] = await rankCandidatesWithGemini({
          dressAnalysis,
          category: cat,
          candidates: filtered,
        });
      })
    );

    const optimized = optimizeLookForBudget({
      candidatesByCategory,
      selectedCategories,
      budgetInr: Number(budgetInr),
    });

    if (!optimized.ok) {
      return res.status(422).json({ success: false, ...optimized });
    }

    const tryOn = await generateTryOnImage({
      dressImageBase64,
      dressMimeType,
      hasPerson: Boolean(hasPerson),
      selectedItems: optimized.items,
      dressAnalysis,
    });

    return res.json({
      success: true,
      items: optimized.items,
      totalSpent: optimized.totalSpent,
      remainingBudget: optimized.remainingBudget,
      tryOnImage: {
        dataUrl: `data:${tryOn.mimeType};base64,${tryOn.base64}`,
        isModelPreview: tryOn.isModelPreview,
      },
    });
  } catch (err) {
    return next(err);
  }
};
