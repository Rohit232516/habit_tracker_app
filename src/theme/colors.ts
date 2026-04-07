export const colors = {
  // Base
  background: '#0F0F14',
  surface: '#1A1A24',
  surfaceLight: '#242436',
  card: '#1E1E2E',

  // Brand
  primary: '#7C5CFC',
  primaryLight: '#9B82FC',
  primaryDark: '#5A3ED9',
  accent: '#00D9FF',

  // Text
  text: '#EAEAEF',
  textSecondary: '#9494A8',
  textMuted: '#5E5E72',

  // Status
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',

  // Border
  border: '#2A2A3C',
  borderLight: '#35354A',

  // Category Colors
  categories: {
    health: '#34D399',
    fitness: '#F97316',
    study: '#3B82F6',
    work: '#8B5CF6',
    mindfulness: '#EC4899',
    creative: '#F59E0B',
    social: '#06B6D4',
    nutrition: '#10B981',
  } as Record<string, string>,
};

export const HABIT_CATEGORIES = [
  { key: 'health', label: 'Health', icon: 'heart', color: colors.categories.health },
  { key: 'fitness', label: 'Fitness', icon: 'barbell', color: colors.categories.fitness },
  { key: 'study', label: 'Study', icon: 'book', color: colors.categories.study },
  { key: 'work', label: 'Work', icon: 'briefcase', color: colors.categories.work },
  { key: 'mindfulness', label: 'Mindfulness', icon: 'leaf', color: colors.categories.mindfulness },
  { key: 'creative', label: 'Creative', icon: 'color-palette', color: colors.categories.creative },
  { key: 'social', label: 'Social', icon: 'people', color: colors.categories.social },
  { key: 'nutrition', label: 'Nutrition', icon: 'nutrition', color: colors.categories.nutrition },
];
