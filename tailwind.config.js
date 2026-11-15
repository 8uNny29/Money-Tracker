/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // ============================================
      // COLOR SYSTEM
      // ============================================
      colors: {
        // Data colors (semantic)
        success: '#047857',      // emerald-700
        warning: '#D97706',      // amber-600
        critical: '#B91C1C',     // red-700

        // Data-specific colors
        income: '#065F46',       // emerald-800
        expense: '#7C2D12',      // red-900
        neutral: '#44403C',      // stone-700
        transfer: '#B45309',     // amber-700

        // Chart colors
        needs: '#3730A3',        // indigo-800
        wants: '#B45309',        // amber-700
        savings: '#047857',      // emerald-700
        deficit: '#B91C1C',      // red-700

        // Accent (interactive)
        primary: {
          DEFAULT: '#1E40AF',    // blue-800
          hover: '#1E3A8A',      // blue-900
          light: '#DBEAFE',      // blue-100
        },

        // UI colors
        ui: {
          bg: {
            light: '#FFFFFF',
            dark: '#0C0A09',     // stone-950 - true black
          },
          text: {
            light: '#1C1917',    // stone-900
            dark: '#FAFAF9',     // stone-50
          },
          'text-muted': {
            light: '#57534E',    // stone-600
            dark: '#A8A29E',     // stone-400
          },
          border: {
            light: '#E7E5E4',    // stone-200
            dark: '#292524',     // stone-800
          },
          'border-subtle': {
            light: '#F5F5F4',    // stone-100
            dark: '#1C1917',     // stone-900
          },
          surface: {
            light: '#FAFAF9',    // stone-50
            dark: '#1C1917',     // stone-900
          },
        },
      },

      // ============================================
      // TYPOGRAPHY SCALE
      // ============================================
      fontSize: {
        'display': ['32px', { lineHeight: '38px', fontWeight: '700' }],
        'title': ['20px', { lineHeight: '26px', fontWeight: '700' }],
        'subtitle': ['16px', { lineHeight: '22px', fontWeight: '600' }],
        'body': ['15px', { lineHeight: '22px', fontWeight: '400' }],
        'caption': ['13px', { lineHeight: '18px', fontWeight: '400' }],
        'micro': ['11px', { lineHeight: '14px', fontWeight: '500', letterSpacing: '0.8px' }],
      },

      // ============================================
      // SPACING SCALE
      // ============================================
      spacing: {
        'micro': '6px',
        'small': '12px',
        'base': '18px',
        'medium': '24px',
        'large': '36px',
        'xlarge': '48px',
      },

      // ============================================
      // BORDER RADIUS
      // ============================================
      borderRadius: {
        'none': '0',
        'subtle': '4px',
        'medium': '8px',
        'pill': '9999px',
      },

      // ============================================
      // BORDER WIDTH
      // ============================================
      borderWidth: {
        'accent-slim': '2px',
        'accent-medium': '3px',
        'accent-thick': '4px',
      },
    },
  },
  plugins: [],
}
