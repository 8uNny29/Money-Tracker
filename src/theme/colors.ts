// Design system color palette
export const colors = {
  // Primary brand color (Blue)
  primary: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB', // main primary
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
  },

  // Semantic colors
  success: {
    light: '#10B981', // income
    DEFAULT: '#059669',
    dark: '#047857',
  },
  danger: {
    light: '#EF4444', // expense
    DEFAULT: '#DC2626',
    dark: '#B91C1C',
  },
  warning: {
    light: '#FBBF24',
    DEFAULT: '#F59E0B',
    dark: '#D97706',
  },

  // Financial health
  health: {
    healthy: '#10B981',
    warning: '#F59E0B',
    critical: '#EF4444',
  },

  // Neutral grays
  gray: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },

  // Special backgrounds
  background: {
    light: '#F8FAFC',
    dark: '#0F172A',
  },
  card: {
    light: '#FFFFFF',
    dark: '#1E293B',
  },
  surface: {
    light: '#F1F5F9',
    dark: '#334155',
  },
} as const;
