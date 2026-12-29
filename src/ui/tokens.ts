export const palette = {
  canvas: '#F6F5F2',
  surface: '#FFFFFF',
  surfaceAlt: '#F0EFEB',
  ink: '#171A1F',
  muted: '#5B6472',
  hairline: '#E2E0DA',
  accent: '#1F2937',
  accentSoft: '#E8EAED',
  inverse: '#FFFFFF',
  success: '#036A4F',
  successSoft: '#DDF3E9',
  danger: '#BE123C',
  dangerSoft: '#FCE8ED',
  warning: '#9A4A06',
  warningSoft: '#FDF1D8',
  hero: '#11151B',
  heroInk: '#F5F6F7',
  heroMuted: '#9AA3AF',
  heroAccent: '#E5E7EB',
  heroSuccess: '#34D399',
  heroDanger: '#FB7185',
  heroLine: '#2A2F37',
} as const;

export const darkPalette = {
  canvas: '#0D0F12',
  surface: '#15181D',
  surfaceAlt: '#1D2128',
  ink: '#F2F3F5',
  muted: '#9AA3AF',
  hairline: '#2A2F37',
  accent: '#E5E7EB',
  accentSoft: '#262B33',
  inverse: '#0D0F12',
  success: '#34D399',
  successSoft: '#0C2B21',
  danger: '#FB7185',
  dangerSoft: '#3A1420',
  warning: '#FBBF24',
  warningSoft: '#3A2A0B',
  hero: '#F3F4F6',
  heroInk: '#11151B',
  heroMuted: '#5B6472',
  heroAccent: '#1F2937',
  heroSuccess: '#047857',
  heroDanger: '#BE123C',
  heroLine: '#D9DBDF',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

/** Foreground for saturated swatches (account colors) that stay vivid in both modes. */
export const onColor = '#FFFFFF';
