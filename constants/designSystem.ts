/**
 * Money Tracker Design System
 * Anti-slop design tokens aligned with VISION.md principles:
 * - ENERGY 1 (Calm): GOV.UK-style, functional
 * - RHYTHM 2 (Balanced): Consistent with intentional hierarchy
 * - MOTION 1 (Static): Minimal animation
 * - Data-first: Numbers prominent, chrome minimal
 */

// ============================================
// COLOR SYSTEM
// ============================================

/**
 * Data colors: for metrics, charts, semantic status
 * Darker tones = serious, not startup-y
 */
export const DataColors = {
  success: '#047857',      // emerald-700
  warning: '#D97706',      // amber-600
  critical: '#B91C1C',     // red-700
  income: '#065F46',       // emerald-800
  expense: '#7C2D12',      // red-900
  neutral: '#44403C',      // stone-700
  transfer: '#B45309',     // amber-700
} as const;

/**
 * UI colors: background, borders, text
 * Stone palette for warmth, not cold grays
 */
export const UIColors = {
  light: {
    bg: '#FFFFFF',
    text: '#1C1917',           // stone-900
    textMuted: '#57534E',      // stone-600
    border: '#E7E5E4',         // stone-200
    borderSubtle: '#F5F5F4',   // stone-100
    surface: '#FAFAF9',        // stone-50
  },
  dark: {
    bg: '#0C0A09',             // stone-950 - true black
    text: '#FAFAF9',           // stone-50
    textMuted: '#A8A29E',      // stone-400
    border: '#292524',         // stone-800
    borderSubtle: '#1C1917',   // stone-900
    surface: '#1C1917',        // stone-900
  },
} as const;

/**
 * Accent colors: interactive elements (buttons, links, active states)
 */
export const AccentColors = {
  primary: '#1E40AF',        // blue-800 - darker, less flashy
  primaryHover: '#1E3A8A',   // blue-900
  primaryLight: '#DBEAFE',   // blue-100
} as const;

/**
 * Chart colors: for expense breakdown, category colors
 * Distinct, accessible, not bright
 */
export const ChartColors = {
  needs: '#3730A3',          // indigo-800
  wants: '#B45309',          // amber-700
  savings: '#047857',        // emerald-700
  deficit: '#B91C1C',        // red-700
  uncategorized: '#57534E',  // stone-600
} as const;

// ============================================
// TYPOGRAPHY SCALE
// ============================================

/**
 * Type scale with bigger jumps for clear hierarchy
 * Not 2px increments (14, 16, 18) - that's AI pattern
 * Human pattern: intentional jumps (11, 13, 15, 20, 32)
 */
export const FontSizes = {
  display: 32,     // Financial Health title
  title: 20,       // Section headers
  subtitle: 16,    // Card labels, list item titles
  body: 15,        // Default text
  caption: 13,     // Metadata, helper text
  micro: 11,       // Tiny labels, uppercase tracking
} as const;

export const FontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const LineHeights = {
  display: 38,
  title: 26,
  subtitle: 22,
  body: 22,
  caption: 18,
  micro: 14,
} as const;

/**
 * Letter spacing for micro text (uppercase labels)
 */
export const LetterSpacing = {
  micro: 0.8,      // tracking-wide for 11px uppercase
  normal: 0,
} as const;

// ============================================
// SPACING SCALE
// ============================================

/**
 * Intentional spacing, not kelipatan 4
 * 18px base instead of 16px = more breathable
 */
export const Spacing = {
  micro: 6,        // Tight spacing (icon-to-text)
  small: 12,       // List item internal padding
  base: 18,        // Default spacing (replaces p-4)
  medium: 24,      // Section spacing
  large: 36,       // Major section breaks
  xlarge: 48,      // Screen-level spacing
} as const;

// ============================================
// BORDER RADIUS
// ============================================

/**
 * Strategic mix: sharp for data, round for interactive
 */
export const BorderRadius = {
  none: 0,         // Data cards, stat displays, list items
  subtle: 4,       // Buttons, inputs
  medium: 8,       // Modal, bottom sheet
  pill: 9999,      // Badges, tags
} as const;

// ============================================
// ELEVATION (BORDERS > SHADOWS)
// ============================================

/**
 * GOV.UK style: borders instead of shadows
 * Shadows only for floating elements (modal, dropdown)
 */
export const Elevation = {
  flat: {
    borderWidth: 1,
    shadowOpacity: 0,
  },
  raised: {
    borderWidth: 1,
    borderBottomWidth: 2,
    shadowOpacity: 0,
  },
  floating: {
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
} as const;

// ============================================
// SEMANTIC TOKENS
// ============================================

/**
 * Border accent widths for semantic highlighting
 */
export const AccentBorder = {
  slim: 2,         // Health status bar border-l
  medium: 3,       // StatCard border-t
  thick: 4,        // Active tab indicator border-t
} as const;

/**
 * Status-based color mapping
 */
export const StatusColors = {
  healthy: DataColors.success,
  warning: DataColors.warning,
  critical: DataColors.critical,
  good: DataColors.success,
  poor: DataColors.critical,
} as const;

// ============================================
// LAYOUT CONSTANTS
// ============================================

/**
 * Container widths, grid columns
 */
export const Layout = {
  screenPadding: Spacing.base,
  sectionGap: Spacing.large,
  cardPadding: Spacing.base,
  listItemHeight: 72,
  statCardMinHeight: 88,
  fabSize: 56,
  tabBarHeight: 64,
} as const;

// ============================================
// ANIMATION (MINIMAL)
// ============================================

/**
 * MOTION 1 (Static): minimal animation
 * Only for feedback, not decoration
 */
export const Animation = {
  duration: {
    instant: 100,
    fast: 200,
    normal: 300,
  },
  easing: 'ease-in-out',
} as const;

// ============================================
// EXPORTS
// ============================================

export const DesignSystem = {
  colors: {
    data: DataColors,
    ui: UIColors,
    accent: AccentColors,
    chart: ChartColors,
    status: StatusColors,
  },
  typography: {
    size: FontSizes,
    weight: FontWeights,
    lineHeight: LineHeights,
    letterSpacing: LetterSpacing,
  },
  spacing: Spacing,
  borderRadius: BorderRadius,
  elevation: Elevation,
  accentBorder: AccentBorder,
  layout: Layout,
  animation: Animation,
} as const;

export type DesignSystemType = typeof DesignSystem;
