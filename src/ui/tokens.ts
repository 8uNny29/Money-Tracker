export const palette = {
  canvas: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2F8',
  ink: '#0F172A',
  muted: '#5B6472',
  hairline: '#E2E8F0',
  accent: '#1D4ED8',
  accentSoft: '#DBEAFE',
  inverse: '#FFFFFF',
  success: '#036A4F',
  successSoft: '#DDF3E9',
  danger: '#BE123C',
  dangerSoft: '#FCE8ED',
  warning: '#9A4A06',
  warningSoft: '#FDF1D8',
  glass: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.65)',
  scrim: 'rgba(15, 23, 42, 0.45)',
  track: '#EEF2F8',
  focus: '#1D4ED8',
  heroStart: '#1E3A8A',
  heroEnd: '#1D4ED8',
  hero: '#1D4ED8',
  heroInk: '#FFFFFF',
  heroMuted: '#D7E2FF',
  heroAccent: '#BFDBFE',
  heroSuccess: '#A7F3D0',
  heroDanger: '#FECDD3',
  heroLine: 'rgba(255, 255, 255, 0.22)',
  heroHighlight: 'rgba(255, 255, 255, 0.14)',
  heroHighlightSoft: 'rgba(255, 255, 255, 0.08)',
  // Semantic aliases — same values as status colors, named by meaning.
  income: '#036A4F',
  expense: '#BE123C',
  transfer: '#1D4ED8',
} as const;

export const darkPalette = {
  canvas: '#080B12',
  surface: '#10151F',
  surfaceAlt: '#171E2B',
  ink: '#F1F5F9',
  muted: '#94A3B8',
  hairline: '#243044',
  accent: '#60A5FA',
  accentSoft: '#172554',
  inverse: '#080B12',
  success: '#34D399',
  successSoft: '#0C2B21',
  danger: '#FB7185',
  dangerSoft: '#3A1420',
  warning: '#FBBF24',
  warningSoft: '#3A2A0B',
  glass: 'rgba(15, 23, 42, 0.66)',
  glassBorder: 'rgba(148, 163, 184, 0.22)',
  scrim: 'rgba(0, 0, 0, 0.6)',
  track: '#171E2B',
  focus: '#60A5FA',
  heroStart: '#1E3A8A',
  heroEnd: '#2563EB',
  hero: '#1E40AF',
  heroInk: '#FFFFFF',
  heroMuted: '#D7E2FF',
  heroAccent: '#BFDBFE',
  heroSuccess: '#A7F3D0',
  heroDanger: '#FECDD3',
  heroLine: 'rgba(255, 255, 255, 0.22)',
  heroHighlight: 'rgba(255, 255, 255, 0.14)',
  heroHighlightSoft: 'rgba(255, 255, 255, 0.08)',
  income: '#34D399',
  expense: '#FB7185',
  transfer: '#60A5FA',
} as const;

export const radius = {
  sm: 10,
  md: 12,
  lg: 20,
  full: 999,
} as const;

/** 4pt spacing scale. Mirrors `spacing` in tailwind.config.js. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  stack: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

/** Semantic layout metrics shared by screens and components. */
export const layout = {
  gutter: 20,
  cardPad: 16,
  sectionGap: 24,
  stackGap: 12,
  rowMinHeight: 56,
  tapMin: 44,
  bottomInset: {
    tabBar: 112,
    fab: 104,
    form: 32,
  },
} as const;

/** Named type scale. Mirrors `fontSize` in tailwind.config.js. */
export const typeScale = {
  display: { size: 34, lineHeight: 40, weight: '800' },
  title: { size: 24, lineHeight: 32, weight: '700' },
  headline: { size: 20, lineHeight: 26, weight: '700' },
  subtitle: { size: 17, lineHeight: 24, weight: '600' },
  body: { size: 15, lineHeight: 22, weight: '400' },
  caption: { size: 13, lineHeight: 18, weight: '400' },
  label: { size: 12, lineHeight: 16, weight: '600' },
  overline: { size: 11, lineHeight: 16, weight: '600' },
} as const;

/** Foreground for saturated swatches (account colors) that stay vivid in both modes. */
export const onColor = '#FFFFFF';
