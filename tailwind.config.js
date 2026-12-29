/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: { light: '#F6F5F2', dark: '#0D0F12' },
        surface: { light: '#FFFFFF', dark: '#15181D' },
        surfaceAlt: { light: '#F0EFEB', dark: '#1D2128' },
        ink: { light: '#171A1F', dark: '#F2F3F5' },
        muted: { light: '#5B6472', dark: '#9AA3AF' },
        hairline: { light: '#E2E0DA', dark: '#2A2F37' },
        accent: {
          light: '#1F2937',
          dark: '#E5E7EB',
          soft: { light: '#E8EAED', dark: '#262B33' },
        },
        inverse: { light: '#FFFFFF', dark: '#0D0F12' },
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
        hero: {
          bg: { light: '#11151B', dark: '#F3F4F6' },
          ink: { light: '#F5F6F7', dark: '#11151B' },
          muted: { light: '#9AA3AF', dark: '#5B6472' },
          accent: { light: '#E5E7EB', dark: '#1F2937' },
          success: { light: '#34D399', dark: '#047857' },
          danger: { light: '#FB7185', dark: '#BE123C' },
          line: { light: '#2A2F37', dark: '#D9DBDF' },
        },
      },
      borderRadius: {
        card: '18px',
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
