/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: { light: '#F4F6FB', dark: '#080B12' },
        surface: { light: '#FFFFFF', dark: '#10151F' },
        surfaceAlt: { light: '#EEF2F8', dark: '#171E2B' },
        ink: { light: '#0F172A', dark: '#F1F5F9' },
        muted: { light: '#5B6472', dark: '#94A3B8' },
        hairline: { light: '#E2E8F0', dark: '#243044' },
        accent: {
          light: '#1D4ED8',
          dark: '#60A5FA',
          soft: { light: '#DBEAFE', dark: '#172554' },
        },
        inverse: { light: '#FFFFFF', dark: '#080B12' },
        success: {
          light: '#036A4F',
          dark: '#34D399',
          soft: { light: '#DDF3E9', dark: '#0C2B21' },
        },
        danger: {
          light: '#BE123C',
          dark: '#FB7185',
          soft: { light: '#FCE8ED', dark: '#3A1420' },
        },
        warning: {
          light: '#9A4A06',
          dark: '#FBBF24',
          soft: { light: '#FDF1D8', dark: '#3A2A0B' },
        },
        glass: {
          light: 'rgba(255, 255, 255, 0.72)',
          dark: 'rgba(15, 23, 42, 0.66)',
        },
        glassBorder: {
          light: 'rgba(255, 255, 255, 0.65)',
          dark: 'rgba(148, 163, 184, 0.22)',
        },
        hero: {
          bg: { light: '#1D4ED8', dark: '#1E40AF' },
          start: { light: '#1E3A8A', dark: '#1E3A8A' },
          end: { light: '#1D4ED8', dark: '#2563EB' },
          ink: { light: '#FFFFFF', dark: '#FFFFFF' },
          muted: { light: '#D7E2FF', dark: '#D7E2FF' },
          accent: { light: '#BFDBFE', dark: '#BFDBFE' },
          success: { light: '#A7F3D0', dark: '#A7F3D0' },
          danger: { light: '#FECDD3', dark: '#FECDD3' },
          line: { light: 'rgba(255, 255, 255, 0.22)', dark: 'rgba(255, 255, 255, 0.22)' },
        },
      },
      borderRadius: {
        card: '20px',
        control: '12px',
        chip: '999px',
        sheet: '24px',
      },
      spacing: {
        gutter: '20px',
      },
    },
  },
  plugins: [],
};
