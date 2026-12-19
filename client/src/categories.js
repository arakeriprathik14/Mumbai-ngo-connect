// Colours per cause (the names and descriptions come from the database)
export const COLORS = {
  'child-welfare': '#c2410c',
  'youth-volunteering': '#7c3aed',
  'women-disability': '#be185d',
  'animal-care': '#15803d',
  'elderly-end-of-life': '#475569',
  'food-relief': '#b45309',
  'community-welfare': '#1b6b8a',
};
export const colorFor = (slug) => COLORS[slug] || '#1b6b8a';

export const ICONS = {
  'child-welfare': '🧒',
  'youth-volunteering': '🙌',
  'women-disability': '👩',
  'animal-care': '🐾',
  'elderly-end-of-life': '🧓',
  'food-relief': '🍲',
  'community-welfare': '🏘️',
};
export const iconFor = (slug) => ICONS[slug] || '🤝';

// Illustration for a cause, used until an NGO or event has its own photo
export const causeImage = (slug) => `/images/causes/${slug || 'community-welfare'}.svg`;
