/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: { light: '#EEF1F6', dark: '#090C12' },
        surface: { light: '#FFFFFF', dark: '#131823' },
        surfaceAlt: { light: '#F7F9FC', dark: '#1A2130' },
        ink: { light: '#0B0F19', dark: '#F2F5FA' },
        muted: { light: '#4C566A', dark: '#9BA6B8' },
        hairline: { light: '#D5DBE6', dark: '#2B3648' },
        accent: {
          light: '#1F44E0',
          dark: '#8CA5FF',
          soft: { light: '#DDE5FF', dark: '#1D2A52' },
        },
        inverse: { light: '#FFFFFF', dark: '#0A0D14' },
        success: {
          light: '#08705A',
          dark: '#4ED9A0',
          soft: { light: '#D6F4E8', dark: '#0F3A2C' },
        },
        danger: {
          light: '#C0241A',
          dark: '#FF7B72',
          soft: { light: '#FFECE9', dark: '#3D1714' },
        },
        warning: {
          light: '#8A4B04',
          dark: '#FFC857',
          soft: { light: '#FFF4D6', dark: '#3B2C0B' },
        },
        hero: {
          bg: { light: '#0B0F19', dark: '#F1F4FA' },
          ink: { light: '#F7F8FC', dark: '#0B0F19' },
          muted: { light: '#A7B1C4', dark: '#4C566A' },
          accent: { light: '#9DB2FF', dark: '#1F44E0' },
          success: { light: '#5FE3B0', dark: '#08705A' },
          danger: { light: '#FF9B93', dark: '#C0241A' },
          line: { light: '#2A3348', dark: '#D5DBE6' },
        },
      },
      borderRadius: {
        card: '22px',
        control: '14px',
        chip: '999px',
        sheet: '26px',
      },
      spacing: {
        gutter: '20px',
      },
    },
  },
  plugins: [],
};
