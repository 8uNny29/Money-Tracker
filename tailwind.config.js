/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: { light: '#F7F5F0', dark: '#121312' },
        surface: { light: '#FFFFFF', dark: '#1A1B1A' },
        ink: { light: '#17181A', dark: '#F2F0EA' },
        muted: { light: '#6B6F76', dark: '#A2A6A0' },
        hairline: { light: '#E3DFD6', dark: '#2C2E2C' },
        accent: {
          light: '#0F766E',
          dark: '#34A899',
          soft: { light: '#E4F1EE', dark: '#17302C' },
        },
        danger: {
          light: '#B42318',
          dark: '#F27A6E',
          soft: { light: '#FBEAE8', dark: '#351C19' },
        },
        warning: {
          light: '#B54708',
          dark: '#E0A05A',
          soft: { light: '#FCF0E3', dark: '#33241A' },
        },
      },
      borderRadius: {
        card: '12px',
        control: '8px',
        sheet: '16px',
      },
      spacing: {
        gutter: '16px',
      },
    },
  },
  plugins: [],
};
