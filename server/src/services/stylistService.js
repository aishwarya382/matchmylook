import { isPlaceholderEnv } from '../config/constants.js';

export const ALL_CATEGORIES = [
  'lipstick',
  'earrings',
  'necklace',
  'bangles',
  'hip_chain',
  'maang_tikka',
  'ring',
  'anklet',
  'footwear',
];

export const CATEGORY_LABELS = {
  lipstick: 'Lipstick',
  earrings: 'Earrings',
  necklace: 'Necklace',
  bangles: 'Bangles',
  hip_chain: 'Hip Chain',
  maang_tikka: 'Maang Tikka',
  ring: 'Ring',
  anklet: 'Anklet',
  footwear: 'Footwear',
};

const FLASH_MODEL = process.env.AI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const TRYON_MODEL = process.env.TRYON_MODEL?.trim() || 'gemini-2.5-flash-image';

const getGeminiKey = () => {
  if (isPlaceholderEnv(process.env.AI_API_KEY)) {
    const err = new Error('AI_API_KEY is not configured on the server.');
    err.statusCode = 503;
    throw err;
  }
  return process.env.AI_API_KEY.trim();
};

const callGeminiJson = async ({ model = FLASH_MODEL, parts, responseSchema, temperature = 0.2 }) => {
  // 1. Prefer Cloudflare Workers AI FLUX.2 Klein 4B (free tier, true image-to-image)
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (cfAccountId && cfApiToken) {
    const cfEndpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      cfAccountId
    )}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`;

    const form = new FormData();
    form.append('prompt', prompt.slice(0, 2000));
    form.append('width', '768');
    form.append('height', '1024');

    const userBuf = Buffer.from(dressImageBase64, 'base64');
    form.append(
      'input_image_0',
      new Blob([userBuf], { type: dressMimeType || 'image/jpeg' }),
      'user-photo.jpg'
    );

    productImages.slice(0, 3).forEach((p, idx) => {
      const pBuf = Buffer.from(p.data, 'base64');
      form.append(
        `input_image_${idx + 1}`,
        new Blob([pBuf], { type: p.mimeType || 'image/jpeg' }),
        `product-${idx + 1}.jpg`
      );
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    let cfRes;
    try {
      cfRes = await fetch(cfEndpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfApiToken}` },
        body: form,
        signal: controller.signal,
      });
    } catch (e) {
      clearTimeout(timer);
      const err = new Error(
        e.name === 'AbortError'
          ? 'Cloudflare Workers AI image generation timed out.'
          : `Cloudflare Workers AI request failed: ${e.message}`
      );
      err.statusCode = 504;
      throw err;
    }
    clearTimeout(timer);

    const contentType = cfRes.headers.get('content-type') || '';
    if (!cfRes.ok) {
      const errPayload = await cfRes.json().catch(() => ({}));
      const msg =
        errPayload?.errors?.[0]?.message ||
        errPayload?.error ||
        `Cloudflare Workers AI error (${cfRes.status})`;
      const err = new Error(msg);
      err.statusCode = cfRes.status === 429 ? 503 : 502;
      throw err;
    }

    if (contentType.startsWith('image/')) {
      const buf = Buffer.from(await cfRes.arrayBuffer());
      return {
        base64: buf.toString('base64'),
        mimeType: contentType.split(';')[0].trim(),
        isModelPreview: !hasPerson,
      };
    }

    const cfJson = await cfRes.json().catch(() => ({}));
    const b64 = cfJson?.result?.image;
    if (!b64) {
      throw new Error('Cloudflare Workers AI did not return an image.');
    }
    return {
      base64: b64,
      mimeType: 'image/png',
      isModelPreview: !hasPerson,
    };
  }

  // 2. Fallback to Gemini if Cloudflare Workers AI is not configured
  const apiKey = getGeminiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
      ...(responseSchema ? { responseSchema } : {}),
    },
  };

  const maxAttempts = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const payload = await res.json().catch(() => ({}));
    if (res.ok) {
      const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini returned an empty response.');
      return JSON.parse(text);
    }

    lastError = new Error(payload?.error?.message || `Gemini API error (${res.status})`);
    lastError.statusCode = res.status === 429 || res.status === 503 ? 503 : 502;
    if (![429, 503, 504].includes(res.status) || attempt === maxAttempts) {
      throw lastError;
    }
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }

  throw lastError;
};

/**
 * Step 1: Analyze dress photo with Gemini Flash vision + structured JSON output.
 */
export const analyzeDressWithGemini = async ({
  imageBase64,
  mimeType,
  occasion,
  budgetInr,
  selectedCategories,
}) => {
  const categoriesToPlan =
    Array.isArray(selectedCategories) && selectedCategories.length > 0
      ? selectedCategories
      : ALL_CATEGORIES;

  const prompt = `You are an expert Indian & global fashion stylist.
Analyze the uploaded image of a dress (or person wearing a dress).
Occasion requested by user: ${occasion || 'auto-detect from dress'}.
Total budget: ₹${budgetInr} INR.
Categories to plan: ${categoriesToPlan.join(', ')}.

Return structured JSON with:
1. dressType, mainColor (name + hex), secondaryColor (name + hex), neckline, sleeveLength, metalTone (work/embroidery metal tone like gold, silver, rose gold, oxidized silver, or none), style, suitableOccasion, hasPerson (true if a person is visible wearing the dress, false if only the dress/mannequin is shown).
2. preselectedCategories: a sensible subset of [${ALL_CATEGORIES.join(', ')}] suited for this dress and occasion.
3. categoryPlans: for EACH category in [${categoriesToPlan.join(', ')}], provide:
   - category (exact string from the list)
   - searchQuery: a concise, specific Indian shopping search query (e.g., "oxidized silver jhumka earrings", "plum matte lipstick", "gold block heels women") that matches the dress color, metalTone, and style.
   - budgetShare: a decimal between 0.05 and 0.45 representing the share of ₹${budgetInr} for this category. The shares should sum to 1.0.`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      dressType: { type: 'STRING' },
      mainColor: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          hex: { type: 'STRING' },
        },
        required: ['name', 'hex'],
      },
      secondaryColor: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          hex: { type: 'STRING' },
        },
        required: ['name', 'hex'],
      },
      neckline: { type: 'STRING' },
      sleeveLength: { type: 'STRING' },
      metalTone: { type: 'STRING' },
      style: { type: 'STRING' },
      suitableOccasion: { type: 'STRING' },
      hasPerson: { type: 'BOOLEAN' },
      preselectedCategories: {
        type: 'ARRAY',
        items: { type: 'STRING' },
      },
      categoryPlans: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            category: { type: 'STRING' },
            searchQuery: { type: 'STRING' },
            budgetShare: { type: 'NUMBER' },
          },
          required: ['category', 'searchQuery', 'budgetShare'],
        },
      },
    },
    required: [
      'dressType',
      'mainColor',
      'neckline',
      'sleeveLength',
      'metalTone',
      'style',
      'suitableOccasion',
      'hasPerson',
      'preselectedCategories',
      'categoryPlans',
    ],
  };

  return callGeminiJson({
    model: FLASH_MODEL,
    parts: [
      { text: prompt },
      { inline_data: { mime_type: mimeType, data: imageBase64 } },
    ],
    responseSchema,
    temperature: 0,
  });
};

/**
 * Step 2b: Have Gemini score/rank real product candidates for a category.
 * Gemini ONLY returns IDs and matchScore (0-100); it NEVER invents products.
 */
export const rankCandidatesWithGemini = async ({ dressAnalysis, category, candidates }) => {
  if (!candidates || candidates.length === 0) return [];

  const compactList = candidates.map((c) => ({
    id: c.id,
    title: c.title,
    price: c.totalPrice,
    store: c.store,
  }));

  const prompt = `You are a fashion stylist. Given this dress analysis:
- Dress: ${dressAnalysis.dressType}, Main color: ${dressAnalysis.mainColor?.name} (${dressAnalysis.mainColor?.hex}), Metal tone: ${dressAnalysis.metalTone}, Style: ${dressAnalysis.style}, Occasion: ${dressAnalysis.suitableOccasion}

Score each real ${category} candidate from 0 to 100 based on how well it matches the dress's color, metal tone, and style.
Candidates (JSON):
${JSON.stringify(compactList)}

Return JSON with "rankings": array of { id, matchScore, reason }. Only use IDs from the list above.`;

  const responseSchema = {
    type: 'OBJECT',
    properties: {
      rankings: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            id: { type: 'STRING' },
            matchScore: { type: 'NUMBER' },
            reason: { type: 'STRING' },
          },
          required: ['id', 'matchScore', 'reason'],
        },
      },
    },
    required: ['rankings'],
  };

  try {
    const result = await callGeminiJson({
      model: FLASH_MODEL,
      parts: [{ text: prompt }],
      responseSchema,
      temperature: 0,
    });

    const scoreMap = new Map();
    for (const r of result.rankings || []) {
      scoreMap.set(r.id, { matchScore: Number(r.matchScore) || 50, reason: r.reason || '' });
    }

    return candidates.map((c) => {
      const scored = scoreMap.get(c.id);
      return {
        ...c,
        matchScore: scored ? scored.matchScore : 50,
        whyItWorks: scored?.reason || `Complements your ${dressAnalysis.mainColor?.name || ''} ${dressAnalysis.dressType}.`,
      };
    });
  } catch {
    // Fallback: preserve order with descending default score
    return candidates.map((c, idx) => ({
      ...c,
      matchScore: Math.max(40, 85 - idx * 5),
      whyItWorks: `Matches your ${dressAnalysis.mainColor?.name || ''} ${dressAnalysis.dressType}.`,
    }));
  }
};

/**
 * Step 3: Enforce the budget in backend code.
 * Picks the combination with the highest total matchScore where sum(totalPrice) <= budgetInr.
 */
export const optimizeLookForBudget = ({ candidatesByCategory, selectedCategories, budgetInr }) => {
  const missingCategories = [];
  const pools = {};

  for (const cat of selectedCategories) {
    const list = (candidatesByCategory[cat] || []).filter((item) => item.totalPrice > 0);
    if (list.length === 0) {
      missingCategories.push(cat);
    } else {
      // Sort by matchScore desc, then totalPrice asc
      pools[cat] = [...list].sort((a, b) => b.matchScore - a.matchScore || a.totalPrice - b.totalPrice);
    }
  }

  if (missingCategories.length > 0) {
    return {
      ok: false,
      reason: 'NO_PRODUCTS_FOUND',
      missingCategories,
      message: `Could not find in-stock products for: ${missingCategories.map((c) => CATEGORY_LABELS[c] || c).join(', ')}.`,
    };
  }

  // Check absolute minimum possible cost
  let minTotal = 0;
  const cheapestByCat = {};
  for (const cat of selectedCategories) {
    const cheapest = [...pools[cat]].sort((a, b) => a.totalPrice - b.totalPrice)[0];
    cheapestByCat[cat] = cheapest;
    minTotal += cheapest.totalPrice;
  }

  if (minTotal > budgetInr) {
    // Find which category to drop to fit within budget
    let suggestedDrop = null;
    for (const cat of selectedCategories) {
      if (minTotal - cheapestByCat[cat].totalPrice <= budgetInr) {
        if (!suggestedDrop || cheapestByCat[cat].totalPrice < cheapestByCat[suggestedDrop].totalPrice) {
          suggestedDrop = cat;
        }
      }
    }
    if (!suggestedDrop) {
      suggestedDrop = [...selectedCategories].sort(
        (a, b) => cheapestByCat[b].totalPrice - cheapestByCat[a].totalPrice
      )[0];
    }

    return {
      ok: false,
      reason: 'BUDGET_TOO_LOW',
      minimumBudgetNeeded: minTotal,
      suggestedCategoryToDrop: suggestedDrop,
      message: `Your selected ${selectedCategories.length} categories require at least ₹${minTotal}, which exceeds your ₹${budgetInr} budget. Try dropping ${CATEGORY_LABELS[suggestedDrop] || suggestedDrop} or increasing your budget to ₹${minTotal}.`,
    };
  }

  // Start with highest-matchScore item per category, then greedily swap to reduce cost if over budget
  const chosen = {};
  for (const cat of selectedCategories) {
    chosen[cat] = pools[cat][0];
  }

  const getTotal = () => selectedCategories.reduce((sum, cat) => sum + chosen[cat].totalPrice, 0);

  while (getTotal() > budgetInr) {
    let bestSwap = null;
    for (const cat of selectedCategories) {
      const current = chosen[cat];
      for (const candidate of pools[cat]) {
        if (candidate.totalPrice >= current.totalPrice) continue;
        const savings = current.totalPrice - candidate.totalPrice;
        const scoreLoss = Math.max(0, current.matchScore - candidate.matchScore);
        const efficiency = savings / (scoreLoss + 1);
        if (!bestSwap || efficiency > bestSwap.efficiency) {
          bestSwap = { cat, candidate, efficiency };
        }
      }
    }
    if (!bestSwap) break;
    chosen[bestSwap.cat] = bestSwap.candidate;
  }

  const totalSpent = getTotal();
  return {
    ok: true,
    items: chosen,
    totalSpent,
    remainingBudget: Math.max(0, budgetInr - totalSpent),
  };
};

/**
 * Step 4: Generate virtual try-on image using gemini-nano-banana-2.1.
 */
const fetchImageAsBase64 = async (url) => {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const mimeType = contentType.split(';')[0].trim();
    if (!mimeType.startsWith('image/')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return { mimeType, data: buf.toString('base64') };
  } catch {
    return null;
  }
};

export const generateTryOnImage = async ({
  dressImageBase64,
  dressMimeType,
  hasPerson,
  selectedItems,
  dressAnalysis,
  poseVariation = '',
}) => {
  // 1. Prefer Cloudflare Workers AI FLUX.2 Klein 4B (free tier, true image-to-image)
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

  if (cfAccountId && cfApiToken) {
    const cfEndpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
      cfAccountId
    )}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`;

    const form = new FormData();
    form.append('prompt', prompt.slice(0, 2000));
    form.append('width', '768');
    form.append('height', '1024');

    const userBuf = Buffer.from(dressImageBase64, 'base64');
    form.append(
      'input_image_0',
      new Blob([userBuf], { type: dressMimeType || 'image/jpeg' }),
      'user-photo.jpg'
    );

    productImages.slice(0, 3).forEach((p, idx) => {
      const pBuf = Buffer.from(p.data, 'base64');
      form.append(
        `input_image_${idx + 1}`,
        new Blob([pBuf], { type: p.mimeType || 'image/jpeg' }),
        `product-${idx + 1}.jpg`
      );
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    let cfRes;
    try {
      cfRes = await fetch(cfEndpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfApiToken}` },
        body: form,
        signal: controller.signal,
      });
    } catch (e) {
      clearTimeout(timer);
      const err = new Error(
        e.name === 'AbortError'
          ? 'Cloudflare Workers AI image generation timed out.'
          : `Cloudflare Workers AI request failed: ${e.message}`
      );
      err.statusCode = 504;
      throw err;
    }
    clearTimeout(timer);

    const contentType = cfRes.headers.get('content-type') || '';
    if (!cfRes.ok) {
      const errPayload = await cfRes.json().catch(() => ({}));
      const msg =
        errPayload?.errors?.[0]?.message ||
        errPayload?.error ||
        `Cloudflare Workers AI error (${cfRes.status})`;
      const err = new Error(msg);
      err.statusCode = cfRes.status === 429 ? 503 : 502;
      throw err;
    }

    if (contentType.startsWith('image/')) {
      const buf = Buffer.from(await cfRes.arrayBuffer());
      return {
        base64: buf.toString('base64'),
        mimeType: contentType.split(';')[0].trim(),
        isModelPreview: !hasPerson,
      };
    }

    const cfJson = await cfRes.json().catch(() => ({}));
    const b64 = cfJson?.result?.image;
    if (!b64) {
      throw new Error('Cloudflare Workers AI did not return an image.');
    }
    return {
      base64: b64,
      mimeType: 'image/png',
      isModelPreview: !hasPerson,
    };
  }

  // 2. Fallback to Gemini if Cloudflare Workers AI is not configured
  const apiKey = getGeminiKey();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    TRYON_MODEL
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  // Prioritize up to 5 product reference images (total 6 images including user/dress photo)
  const priorityOrder = [
    'necklace',
    'earrings',
    'maang_tikka',
    'bangles',
    'lipstick',
    'footwear',
    'hip_chain',
    'ring',
    'anklet',
  ];

  const orderedItems = priorityOrder
    .filter((cat) => selectedItems[cat])
    .map((cat) => ({ cat, item: selectedItems[cat] }));

  const productImages = [];
  for (const { cat, item } of orderedItems.slice(0, 5)) {
    const img = await fetchImageAsBase64(item.imageUrl);
    if (img) {
      productImages.push({ cat, title: item.title, ...img });
    }
  }

  const itemDescriptions = orderedItems
    .map(({ cat, item }) => `- ${CATEGORY_LABELS[cat] || cat}: ${item.title}`)
    .join('\n');

  const subjectInstruction = hasPerson
    ? 'Preserve the exact person from the first image: their face, skin tone, hair, body shape, and the exact dress they are wearing.'
    : 'The first image shows only a dress. Dress a realistic Indian fashion model in this exact dress (preserving its color, fabric, neckline, embroidery, and silhouette).';

  const variationText = poseVariation
    ? `\nPose/Lighting variation: ${poseVariation}`
    : '';

  const prompt = `${subjectInstruction}
Add ONLY the following selected accessories/items from the reference images, placing each naturally in its correct position:
${itemDescriptions}

Dress context: ${dressAnalysis.dressType}, ${dressAnalysis.mainColor?.name || ''}, ${dressAnalysis.style || ''}.${variationText}
Do not alter the dress design or add unrequested items. Output a clean, realistic, full-look fashion photograph.`;

  const parts = [
    { text: prompt },
    { inline_data: { mime_type: dressMimeType, data: dressImageBase64 } },
    ...productImages.map((p) => ({
      inline_data: { mime_type: p.mimeType, data: p.data },
    })),
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['IMAGE'],
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `Try-on image generation failed (${res.status})`;
    const err = new Error(msg);
    err.statusCode = res.status === 429 || res.status === 503 ? 503 : 502;
    throw err;
  }

  const candidateParts = payload?.candidates?.[0]?.content?.parts || [];
  const imagePart = candidateParts.find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!imagePart) {
    throw new Error('Try-on model did not return an image.');
  }

  const inline = imagePart.inlineData || imagePart.inline_data;
  return {
    base64: inline.data,
    mimeType: inline.mimeType || inline.mime_type || 'image/png',
    isModelPreview: !hasPerson,
  };
};
