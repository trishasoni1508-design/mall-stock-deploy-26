import type { StoreTheme } from '../types/data';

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
};

export function getStoreEmoji(categoryName: string): string {
  const lower = categoryName.toLowerCase();
  if (lower.includes('fashion') || lower.includes('apparel')) return '👗';
  if (lower.includes('electronic') || lower.includes('gadget')) return '📱';
  if (lower.includes('beauty') || lower.includes('cosmetic')) return '💄';
  if (lower.includes('footwear') || lower.includes('shoe')) return '👟';
  if (lower.includes('grocer') || lower.includes('fmcg')) return '🛒';
  if (lower.includes('home') || lower.includes('kitchen')) return '🏠';
  if (lower.includes('toy') || lower.includes('kid')) return '🧸';
  if (lower.includes('book') || lower.includes('stationery')) return '📚';
  return '🏬';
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
