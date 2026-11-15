/**
 * @deprecated Use designSystem.ts instead
 * Legacy theme file - kept for backward compatibility
 * New components should import from constants/designSystem.ts
 */

import { Platform } from 'react-native';

const tintColorLight = '#1E40AF'; // Updated to match new primary
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#1C1917',        // stone-900
    background: '#FFFFFF',
    tint: tintColorLight,
    icon: '#57534E',        // stone-600
    tabIconDefault: '#57534E',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#FAFAF9',        // stone-50
    background: '#0C0A09',  // stone-950
    tint: tintColorDark,
    icon: '#A8A29E',        // stone-400
    tabIconDefault: '#A8A29E',
    tabIconSelected: tintColorDark,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
