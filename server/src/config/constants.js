export const USER_ROLES = ['customer', 'seller', 'admin'];

export const BUDGET_TIERS = ['budget', 'mid-range', 'luxury'];

export const GENDER_OPTIONS = ['women', 'men', 'unisex'];

export const STYLE_PREFERENCES = ['western', 'indian', 'indo-western'];

export const PRODUCT_CATEGORIES = [
  'jewelry',
  'footwear',
  'bag',
  'belt',
  'hairAccessories',
  'makeup',
];

export const isPlaceholderEnv = (value) => {
  const trimmed = String(value || '').trim();
  return !trimmed || /^your_/i.test(trimmed) || /^<.*>$/.test(trimmed);
};
