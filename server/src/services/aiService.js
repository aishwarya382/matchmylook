import { isPlaceholderEnv } from '../config/constants.js';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-4-20250514';

export const isAiConfigured = () => !isPlaceholderEnv(process.env.AI_API_KEY);

const normalizeHex = (hex, fallback = '#C8A97E') => {
  if (typeof hex !== 'string') return fallback;
  const cleaned = hex.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const [, r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
};

const extractJsonFromText = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI returned an empty response.');
  }

  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      try {
        return JSON.parse(fenceMatch[1].trim());
      } catch {
        // Fall through to brace extraction
      }
    }

    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch {
        // Fall through to controlled error
      }
    }

    throw new Error('Failed to parse structured JSON from AI response.');
  }
};

const getAiConfig = () => {
  if (!isAiConfigured()) {
    const err = new Error('Image upload/AI service not configured');
    err.statusCode = 503;
    throw err;
  }

  const apiKey = process.env.AI_API_KEY.trim();
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const model =
    process.env.AI_MODEL?.trim() ||
    (provider === 'anthropic' ? DEFAULT_ANTHROPIC_MODEL : DEFAULT_GEMINI_MODEL);

  return { provider, apiKey, model };
};

/**
 * Call Gemini Vision / Text API via native fetch.
 */
const callGemini = async ({ apiKey, model, prompt, imageBase64, mimeType }) => {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts = [{ text: prompt }];
  if (imageBase64 && mimeType) {
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: imageBase64,
      },
    });
  }

  const requestBody = JSON.stringify({
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.4,
      responseMimeType: 'application/json',
    },
  });

  const maxAttempts = 3;
  let response;
  let payload = {};

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestBody,
    });

    payload = await response.json().catch(() => ({}));
    if (response.ok) break;

    const isTransient = [429, 503, 504].includes(response.status);
    if (!isTransient || attempt === maxAttempts) {
      const message = payload?.error?.message || `Gemini API error (${response.status})`;
      const err = new Error(message);
      err.statusCode = response.status === 429 || response.status === 503 ? 503 : 502;
      throw err;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  return extractJsonFromText(text);
};

/**
 * Call Anthropic Claude Vision / Text API via native fetch.
 */
const callAnthropic = async ({ apiKey, model, prompt, imageBase64, mimeType }) => {
  const content = [];
  if (imageBase64 && mimeType) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: mimeType,
        data: imageBase64,
      },
    });
  }
  content.push({ type: 'text', text: prompt });

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1800,
      temperature: 0.4,
      messages: [{ role: 'user', content }],
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload?.error?.message || `Anthropic API error (${response.status})`;
    const err = new Error(message);
    err.statusCode = 502;
    throw err;
  }

  const text = payload?.content?.find((block) => block.type === 'text')?.text;
  return extractJsonFromText(text);
};

const invokeAi = async (options) => {
  const { provider, apiKey, model } = getAiConfig();
  if (provider === 'anthropic' || provider === 'claude') {
    return callAnthropic({ apiKey, model, ...options });
  }
  return callGemini({ apiKey, model, ...options });
};

/**
 * Step 1: Analyze uploaded dress image with Vision AI and return structured garment attributes.
 */
export const analyzeDressImage = async ({ imageBuffer, mimeType }) => {
  const imageBase64 = imageBuffer.toString('base64');

  const prompt = `You are a senior fashion stylist and garment vision analyst.
Inspect the outfit/dress in this photo and return ONLY valid JSON matching this exact structure:
{
  "colors": [
    { "name": "Primary color name", "hex": "#RRGGBB" },
    { "name": "Secondary color name (if any)", "hex": "#RRGGBB" }
  ],
  "pattern": "solid | floral | striped | embroidered | geometric | polka dot | sequin | brocade | printed | etc.",
  "neckline": "v-neck | sweetheart | crew | square | off-shoulder | halter | mandarin | boat | collared | etc.",
  "sleeve": "sleeveless | cap | short | three-quarter | full | puff | bell | etc.",
  "length": "mini | knee-length | midi | maxi | floor-length | ankle-length | etc.",
  "fabric": "cotton | silk | satin | chiffon | georgette | velvet | linen | denim | lace | organza | knit | etc.",
  "styleOccasion": "casual | party | wedding | office | traditional | cocktail | brunch",
  "summary": "A concise 1-sentence editorial description of the garment."
}

Rules:
- Ensure every hex is a valid 6-digit hex code like #8B1E3F.
- Include 1 to 3 dominant colors actually visible on the dress.
- If a detail is partially obscured, infer the closest visible fashion descriptor accurately.
- Return raw JSON only, no markdown or extra commentary.`;

  const parsed = await invokeAi({ prompt, imageBase64, mimeType });

  const colors = Array.isArray(parsed?.colors) && parsed.colors.length > 0
    ? parsed.colors.slice(0, 4).map((c) => ({
      name: String(c?.name || 'Neutral').trim(),
      hex: normalizeHex(c?.hex, '#D4AF37'),
    }))
    : [{ name: 'Classic Neutral', hex: '#D4AF37' }];

  return {
    colors,
    pattern: String(parsed.pattern || 'solid').trim(),
    neckline: String(parsed.neckline || 'round').trim(),
    sleeve: String(parsed.sleeve || 'sleeveless').trim(),
    length: String(parsed.length || 'midi').trim(),
    fabric: String(parsed.fabric || 'woven blend').trim(),
    styleOccasion: String(parsed.styleOccasion || 'casual').trim().toLowerCase(),
    summary: String(parsed.summary || 'Tailored silhouette ready for curated styling.').trim(),
  };
};

const buildShopLinks = (item, colorName, stylePreference, budget) => {
  const cleanItem = [colorName, item].filter(Boolean).join(' ').trim();
  const encoded = encodeURIComponent(`${cleanItem} ${budget === 'luxury' ? 'designer' : ''}`.trim());

  const links = [
    {
      label: 'Shop on Amazon',
      url: `https://www.amazon.com/s?k=${encoded}&tag=matchmylook-20`,
    },
    {
      label: 'Google Shopping',
      url: `https://www.google.com/search?tbm=shop&q=${encoded}`,
    },
  ];

  if (stylePreference === 'indian' || stylePreference === 'indo-western') {
    links.unshift({
      label: 'Shop on Myntra',
      url: `https://www.myntra.com/${encodeURIComponent(cleanItem.replace(/\s+/g, '-').toLowerCase())}`,
    });
  } else {
    links.unshift({
      label: 'Shop on Nordstrom',
      url: `https://www.nordstrom.com/sr?keyword=${encoded}`,
    });
  }

  return links;
};

const normalizeRecommendationItem = (rawItem, fallbackTitle, stylePreference, budget) => {
  const item = String(rawItem?.item || fallbackTitle).trim();
  const colorName = String(rawItem?.colorName || 'Champagne Gold').trim();
  const colorHex = normalizeHex(rawItem?.colorHex, '#C9A86A');
  const material = String(rawItem?.material || '').trim();
  const whyItWorks = String(
    rawItem?.whyItWorks || 'Balances the garment proportions and complements the palette.'
  ).trim();
  const shopQuery = String(rawItem?.shopQuery || `${colorName} ${item}`).trim();

  return {
    item,
    colorName,
    colorHex,
    material,
    whyItWorks,
    shopQuery,
    shopLinks: buildShopLinks(item, colorName, stylePreference, budget),
  };
};

/**
 * Step 2: Generate accessory recommendations from structured dress attributes, occasion, and filters.
 */
export const recommendAccessories = async ({ dressAttributes, occasion, filters = {} }) => {
  const budget = filters.budget || 'mid-range';
  const gender = filters.gender || 'women';
  const stylePreference = filters.stylePreference || 'western';
  const targetOccasion = occasion || dressAttributes.styleOccasion || 'casual';

  const prompt = `You are a luxury fashion stylist creating a complete accessory pairing plan.

Dress Attributes JSON:
${JSON.stringify(dressAttributes, null, 2)}

Styling Context:
- Target Occasion: ${targetOccasion}
- Style Direction: ${stylePreference} (if indian or indo-western, incorporate culturally authentic pieces like jhumkas, chandbalis, potli bags, juttis, mojaris, kadas, kamarbandh, gajra, or fusion pieces where fitting; if western, lean contemporary/editorial)
- Presentation / Gender: ${gender}
- Budget Tier: ${budget} (tailor material & craftsmanship suggestions accordingly)

Return ONLY valid JSON with this exact schema:
{
  "jewelry": {
    "earrings": {
      "item": "Specific earring style name",
      "colorName": "Color/finish name",
      "colorHex": "#RRGGBB",
      "material": "Material/finish",
      "whyItWorks": "1-2 sentence explanation referencing the dress neckline, color, or occasion",
      "shopQuery": "Short search phrase to shop this item"
    },
    "necklace": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
    "bracelet": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
    "rings": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." }
  },
  "footwear": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
  "bag": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
  "belt": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
  "hairAccessories": { "item": "...", "colorName": "...", "colorHex": "#RRGGBB", "material": "...", "whyItWorks": "...", "shopQuery": "..." },
  "makeup": { "item": "Lip shade & finish (plus subtle eye/cheek note)", "colorName": "Shade name", "colorHex": "#RRGGBB", "material": "Matte/Satin/Gloss", "whyItWorks": "...", "shopQuery": "..." },
  "overallStylingNote": "2-sentence cohesive styling summary tying the entire look together."
}

Rules:
- If the neckline is high/mandarin/heavily embellished, recommend skipping a heavy necklace or choosing a delicate chain/collar accent and explain why in "whyItWorks".
- If a belt shouldn't dominate the silhouette, recommend a sleek waist chain, slim metallic belt, or optional minimal cinch and explain why.
- Every colorHex MUST be a valid 6-digit hex code matching the recommended piece or lip shade.
- Return raw JSON only.`;

  const parsed = await invokeAi({ prompt });

  return {
    jewelry: {
      earrings: normalizeRecommendationItem(parsed?.jewelry?.earrings, 'Sculptural Drop Earrings', stylePreference, budget),
      necklace: normalizeRecommendationItem(parsed?.jewelry?.necklace, 'Delicate Pendant Necklace', stylePreference, budget),
      bracelet: normalizeRecommendationItem(parsed?.jewelry?.bracelet, 'Sleek Cuff Bracelet', stylePreference, budget),
      rings: normalizeRecommendationItem(parsed?.jewelry?.rings, 'Minimalist Stacking Rings', stylePreference, budget),
    },
    footwear: normalizeRecommendationItem(parsed?.footwear, 'Strappy Block Heels', stylePreference, budget),
    bag: normalizeRecommendationItem(parsed?.bag, 'Structured Mini Clutch', stylePreference, budget),
    belt: normalizeRecommendationItem(parsed?.belt, 'Slim Metallic Waist Belt', stylePreference, budget),
    hairAccessories: normalizeRecommendationItem(parsed?.hairAccessories, 'Pearl Hairpin Set', stylePreference, budget),
    makeup: normalizeRecommendationItem(parsed?.makeup, 'Velvet Rose Lip Shade', stylePreference, budget),
    overallStylingNote: String(
      parsed?.overallStylingNote || 'A balanced pairing that elevates the dress silhouette with harmonious textures and tones.'
    ).trim(),
  };
};
