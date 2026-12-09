import type { StoreTheme } from '../types/data';

const CUSTOM_EMOJI_MAP = new Map<string, string>();

const STORE_THEMES: Record<string, StoreTheme> = {
  ALL: {
    key: 'ALL',
    label: 'All Mall Stores',
    emoji: '🏬',
    greeting: 'Hello, Mall Manager 👋',
    accentHex: '#22d3ee',
    accentSecondaryHex: '#8b5cf6',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    glowRgba: 'rgba(34, 211, 238, 0.28)',
  },
  Fashion: {
    key: 'Fashion',
    label: 'Fashion',
    emoji: '👗',
    greeting: 'Hello, Fashion Floor Lead 👗',
    accentHex: '#ec4899',
    accentSecondaryHex: '#a855f7',
    badgeClass: 'border-pink-400/40 bg-pink-500/15 text-pink-200',
    glowRgba: 'rgba(236, 72, 153, 0.28)',
  },
  Electronics: {
    key: 'Electronics',
    label: 'Electronics',
    emoji: '📱',
    greeting: 'Hello, Electronics Lead 📱',
    accentHex: '#38bdf8',
    accentSecondaryHex: '#6366f1',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    glowRgba: 'rgba(56, 189, 248, 0.28)',
  },
  Beauty: {
    key: 'Beauty',
    label: 'Beauty',
    emoji: '💄',
    greeting: 'Hello, Beauty Counter Lead 💄',
    accentHex: '#f472b6',
    accentSecondaryHex: '#f59e0b',
    badgeClass: 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200',
    glowRgba: 'rgba(244, 114, 182, 0.28)',
  },
  Footwear: {
    key: 'Footwear',
    label: 'Footwear',
    emoji: '👟',
    greeting: 'Hello, Footwear Zone Lead 👟',
    accentHex: '#10b981',
    accentSecondaryHex: '#06b6d4',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    glowRgba: 'rgba(16, 185, 129, 0.28)',
  },
  'DIY & Hardware': {
    key: 'DIY & Hardware',
    label: 'DIY & Hardware',
    emoji: '🛠️',
    greeting: 'Hello, DIY & Hardware Lead 🛠️',
    accentHex: '#f59e0b',
    accentSecondaryHex: '#ea580c',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    glowRgba: 'rgba(245, 158, 11, 0.28)',
  },
  'Grocery & Gourmet': {
    key: 'Grocery & Gourmet',
    label: 'Grocery & Gourmet',
    emoji: '🛒',
    greeting: 'Hello, Grocery & Gourmet Lead 🛒',
    accentHex: '#22c55e',
    accentSecondaryHex: '#14b8a6',
    badgeClass: 'border-green-400/40 bg-green-500/15 text-green-200',
    glowRgba: 'rgba(34, 197, 94, 0.28)',
  },
  'Sports & Fitness': {
    key: 'Sports & Fitness',
    label: 'Sports & Fitness',
    emoji: '🏋️',
    greeting: 'Hello, Sports & Fitness Lead 🏋️',
    accentHex: '#06b6d4',
    accentSecondaryHex: '#3b82f6',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    glowRgba: 'rgba(6, 182, 212, 0.28)',
  },
  'Kids & Toys': {
    key: 'Kids & Toys',
    label: 'Kids & Toys',
    emoji: '🧸',
    greeting: 'Hello, Kids & Toys Lead 🧸',
    accentHex: '#a855f7',
    accentSecondaryHex: '#ec4899',
    badgeClass: 'border-purple-400/40 bg-purple-500/15 text-purple-200',
    glowRgba: 'rgba(168, 85, 247, 0.28)',
  },
};

export function registerCustomStoreEmoji(categoryName: string, emoji: string): void {
  if (categoryName.trim() && emoji.trim()) {
    CUSTOM_EMOJI_MAP.set(categoryName.trim().toLowerCase(), emoji.trim());
  }
}

export function getStoreEmoji(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  const custom = CUSTOM_EMOJI_MAP.get(lower);
  if (custom) return custom;

  if (lower.includes('fashion') || lower.includes('apparel')) return '👗';
  if (lower.includes('electronic') || lower.includes('gadget')) return '📱';
  if (lower.includes('beauty') || lower.includes('cosmetic')) return '💄';
  if (lower.includes('footwear') || lower.includes('shoe')) return '👟';
  if (lower.includes('diy') || lower.includes('hardware') || lower.includes('tool')) return '🛠️';
  if (lower.includes('grocer') || lower.includes('gourmet') || lower.includes('fmcg')) return '🛒';
  if (lower.includes('sport') || lower.includes('fitness') || lower.includes('gym')) return '🏋️';
  if (lower.includes('toy') || lower.includes('kid')) return '🧸';
  if (lower.includes('home') || lower.includes('kitchen')) return '🏠';
  if (lower.includes('book') || lower.includes('stationery')) return '📚';
  return '🏪';
}

export function getStoreTheme(selectedCategory: string): StoreTheme {
  if (selectedCategory === 'ALL') {
    return STORE_THEMES.ALL;
  }

  const direct = STORE_THEMES[selectedCategory];
  if (direct) return direct;

  const lower = selectedCategory.toLowerCase();
  if (lower.includes('fashion') || lower.includes('apparel')) {
    return { ...STORE_THEMES.Fashion, key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('electronic') || lower.includes('gadget')) {
    return { ...STORE_THEMES.Electronics, key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('beauty')) {
    return { ...STORE_THEMES.Beauty, key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('footwear') || lower.includes('shoe')) {
    return { ...STORE_THEMES.Footwear, key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('diy') || lower.includes('hardware')) {
    return { ...STORE_THEMES['DIY & Hardware'], key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('grocer') || lower.includes('gourmet')) {
    return { ...STORE_THEMES['Grocery & Gourmet'], key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('sport') || lower.includes('fitness')) {
    return { ...STORE_THEMES['Sports & Fitness'], key: selectedCategory, label: selectedCategory };
  }
  if (lower.includes('kid') || lower.includes('toy')) {
    return { ...STORE_THEMES['Kids & Toys'], key: selectedCategory, label: selectedCategory };
  }

  const emoji = getStoreEmoji(selectedCategory);
  return {
    key: selectedCategory,
    label: selectedCategory,
    emoji,
    greeting: `Hello, ${selectedCategory} Manager ${emoji}`,
    accentHex: '#a78bfa',
    accentSecondaryHex: '#22d3ee',
    badgeClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
    glowRgba: 'rgba(167, 139, 250, 0.28)',
  };
}
