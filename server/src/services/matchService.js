import { uploadBufferToCloudinary } from '../config/cloudinary.js';

const REQUIRED_CATEGORIES = ['top', 'bottom', 'footwear', 'accessories'];

const isValidPick = (pick) =>
  pick &&
  typeof pick === 'object' &&
  typeof pick.name === 'string' &&
  pick.name.trim().length > 0 &&
  typeof pick.color === 'string' &&
  typeof pick.reason === 'string';

const validateMatchPayload = (data) => {
  if (!data || typeof data !== 'object') return false;
  if (!data.detected_item || typeof data.detected_item !== 'object') return false;
  if (!data.best_picks || typeof data.best_picks !== 'object') return false;
  if (typeof data.image_prompt !== 'string' || !data.image_prompt.trim()) return false;

  for (const cat of REQUIRED_CATEGORIES) {
    if (!isValidPick(data.best_picks[cat])) {
      return false;
    }
  }
  return true;
};

const stripJsonFences = (text) =>
  String(text || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

const buildMatchPrompt = ({ occasion, style, gender, budgetInr }) => `
You are an expert Indian fashion stylist. Analyze the uploaded clothing photo and the user's preferences:
- Occasion: ${occasion || 'Casual'}
- Style: ${style || 'Modern'}
- Gender: ${gender || 'Unisex'}
- Budget: ₹${budgetInr || 3000} total

Decide ONE best piece for each category:
- top
- bottom
- footwear
- accessories (watch, bag, jewellery, etc.)
- outerwear (ONLY include if the occasion or season needs it, otherwise omit or set to null)

Return ONLY strict valid JSON (no markdown fences, no extra text) with this exact structure:
{
  "detected_item": {
    "name": "string",
    "category": "string",
    "color": "string",
    "style": "string"
  },
  "best_picks": {
    "top": { "name": "string", "color": "string", "colorHex": "#RRGGBB", "reason": "short reason why it is the best match", "estimatedPriceInr": 1200, "searchQuery": "string" },
    "bottom": { "name": "string", "color": "string", "colorHex": "#RRGGBB", "reason": "short reason", "estimatedPriceInr": 1500, "searchQuery": "string" },
    "footwear": { "name": "string", "color": "string", "colorHex": "#RRGGBB", "reason": "short reason", "estimatedPriceInr": 1800, "searchQuery": "string" },
    "accessories": { "name": "string", "color": "string", "colorHex": "#RRGGBB", "reason": "short reason", "estimatedPriceInr": 700, "searchQuery": "string" },
    "outerwear": null
  },
  "color_palette": [
    { "name": "string", "hex": "#RRGGBB" }
  ],
  "image_prompt": "A detailed editorial fashion flat-lay or full-body studio outfit photograph showing the uploaded item styled with these exact 4-5 picks for a ${occasion || 'Casual'} ${style || 'Modern'} look, clean studio lighting, high fashion."
}
`.trim();

const callGeminiText = async ({ apiKey, model, imageBase64, mimeType, prompt }) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType || 'image/jpeg',
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    err.statusCode = res.status === 429 || res.status === 503 ? 503 : 502;
    throw err;
  }

  const json = await res.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return JSON.parse(stripJsonFences(rawText));
};

export const generateOutfitImage = async (imagePrompt) => {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('AI_API_KEY is not configured');
  }

  const imageModels = [
    process.env.AI_IMAGE_MODEL?.trim(),
    'gemini-2.0-flash-exp-image-generation',
    'gemini-2.5-flash-image',
  ].filter(Boolean);

  for (const model of imageModels) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: imagePrompt }] }],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE'],
          },
        }),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
      const b64 = imgPart?.inlineData?.data || imgPart?.inline_data?.data;
      const mime = imgPart?.inlineData?.mimeType || imgPart?.inline_data?.mime_type || 'image/png';

      if (b64) {
        const buffer = Buffer.from(b64, 'base64');
        const uploaded = await uploadBufferToCloudinary(buffer, mime);
        return uploaded.url;
      }
    } catch {
      // Try next model
    }
  }

  return null;
};

export const generateMatchLook = async ({ imageBuffer, mimeType, occasion, style, gender, budgetInr }) => {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('AI_API_KEY is not configured in server/.env');
    err.statusCode = 503;
    throw err;
  }

  const model = process.env.AI_MODEL?.trim() || 'gemini-2.5-flash';
  const imageBase64 = imageBuffer.toString('base64');
  const prompt = buildMatchPrompt({ occasion, style, gender, budgetInr });

  let parsed = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const candidate = await callGeminiText({ apiKey, model, imageBase64, mimeType, prompt });
      if (validateMatchPayload(candidate)) {
        parsed = candidate;
        break;
      }
    } catch (err) {
      if (attempt === 2) throw err;
    }
  }

  if (!parsed) {
    const err = new Error('AI returned an invalid outfit structure. Please try again.');
    err.statusCode = 502;
    throw err;
  }

  const generatedImageUrl = await generateOutfitImage(parsed.image_prompt);

  return {
    detected_item: parsed.detected_item,
    best_picks: parsed.best_picks,
    color_palette: Array.isArray(parsed.color_palette) ? parsed.color_palette : [],
    image_prompt: parsed.image_prompt,
    generatedImageUrl,
    imageError: generatedImageUrl ? null : "We couldn't create the image this time. Try again.",
  };
};
