/**
 * ProductProvider interface & SerpAPI Google Shopping (India) implementation.
 * Swap providers by implementing `searchProducts({ query, category, maxPriceInr, limit })`.
 */

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const searchCache = new Map();

export class ProductProvider {
  // eslint-disable-next-line no-unused-vars
  async searchProducts({ query, category, maxPriceInr, limit = 8 }) {
    throw new Error('ProductProvider.searchProducts() must be implemented');
  }
}

const parseInrPrice = (raw) => {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/,/g, '');
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const num = Math.round(Number(match[1]));
  return Number.isFinite(num) && num > 0 ? num : null;
};

const parseDeliveryCharge = (deliveryText) => {
  if (!deliveryText || typeof deliveryText !== 'string') return 0;
  const lower = deliveryText.toLowerCase();
  if (lower.includes('free')) return 0;
  const parsed = parseInrPrice(deliveryText);
  return parsed ?? 0;
};

export class SerpApiProductProvider extends ProductProvider {
  constructor(apiKey = process.env.SERPAPI_KEY) {
    super();
    this.apiKey = apiKey;
  }

  async searchProducts({ query, category, maxPriceInr, limit = 8 }) {
    const key = this.apiKey || process.env.SERPAPI_KEY;
    if (!key) {
      const err = new Error('SERPAPI_KEY is not configured on the server.');
      err.statusCode = 503;
      throw err;
    }

    const cacheKey = `${category}::${query.toLowerCase().trim()}::${maxPriceInr || 'any'}`;
    const cached = searchCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.items.slice(0, limit);
    }

    const params = new URLSearchParams({
      engine: 'google_shopping',
      q: query,
      gl: 'in',
      hl: 'en',
      currency: 'INR',
      num: String(Math.min(Math.max(limit * 2, 12), 20)),
      api_key: key,
    });

    const url = `https://serpapi.com/search.json?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      const err = new Error(`SerpAPI request failed (${response.status}): ${text.slice(0, 180)}`);
      err.statusCode = 502;
      throw err;
    }

    const data = await response.json();
    const rawResults = Array.isArray(data.shopping_results) ? data.shopping_results : [];
    const checkedAt = new Date().toISOString();

    const normalized = [];
    const seenUrls = new Set();

    for (const item of rawResults) {
      const price = parseInrPrice(item.extracted_price ?? item.price);
      const imageUrl = item.thumbnail || '';
      const productUrl = item.product_link || item.link || '';
      const title = (item.title || '').trim();
      const store = (item.source || 'Indian Store').trim();

      if (!title || !price || !imageUrl || !productUrl) continue;
      if (seenUrls.has(productUrl)) continue;
      seenUrls.add(productUrl);

      const deliveryCharge = parseDeliveryCharge(item.delivery);
      const totalPrice = price + deliveryCharge;

      if (maxPriceInr && totalPrice > maxPriceInr * 1.35) {
        // Keep slightly above share in case another category is cheaper, but skip wildly expensive items
        continue;
      }

      normalized.push({
        id: String(item.product_id || `${category}_${Buffer.from(productUrl).toString('base64').slice(0, 16)}`),
        category,
        title,
        price,
        deliveryCharge,
        totalPrice,
        imageUrl,
        productUrl,
        store,
        availability: item.in_stock === false ? 'Out of Stock' : 'In Stock',
        priceCheckedAt: checkedAt,
      });
    }

    searchCache.set(cacheKey, { ts: Date.now(), items: normalized });
    return normalized.slice(0, limit);
  }
}

export const getProductProvider = () => new SerpApiProductProvider(process.env.SERPAPI_KEY);
