export const ROLE_HOME_ROUTES = {
  admin: '/admin',
  seller: '/seller',
  customer: '/upload',
};

export const getHomeRouteForRole = (role) => ROLE_HOME_ROUTES[role] || '/upload';

export const OCCASIONS = [
  { value: 'casual', label: 'Casual' },
  { value: 'college', label: 'College' },
  { value: 'interview', label: 'Interview' },
  { value: 'wedding-guest', label: 'Wedding Guest' },
  { value: 'temple-visit', label: 'Temple Visit' },
  { value: 'date', label: 'Date' },
  { value: 'festival', label: 'Festival' },
];

export const BUDGETS = [
  { value: 'budget', label: 'Budget' },
  { value: 'mid-range', label: 'Mid-Range' },
  { value: 'luxury', label: 'Luxury' },
];

export const GENDERS = [
  { value: 'women', label: 'Women' },
  { value: 'men', label: 'Men' },
  { value: 'unisex', label: 'Unisex' },
];

export const STYLES = [
  { value: 'western', label: 'Western' },
  { value: 'indian', label: 'Indian' },
  { value: 'indo-western', label: 'Indo-Western' },
  { value: 'pongal-saree-dhoti', label: 'Pongal (Saree / Dhoti)' },
  { value: 'diwali-festive', label: 'Diwali (Kurta / Lehenga)' },
  { value: 'wedding-heritage', label: 'Wedding Heritage' },
];

export const PRODUCT_CATEGORIES = [
  { value: 'jewelry', label: 'Jewelry' },
  { value: 'footwear', label: 'Footwear' },
  { value: 'bag', label: 'Bag' },
  { value: 'belt', label: 'Belt' },
  { value: 'hairAccessories', label: 'Hair Accessories' },
  { value: 'makeup', label: 'Makeup' },
];
