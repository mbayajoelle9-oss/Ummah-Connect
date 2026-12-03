/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#064E3B', soft: '#0B6B52', tint: '#E6F0EC' },
        night: '#0F172A',
        gold: { DEFAULT: '#C9A227', soft: '#F6EDCB' },
        ivory: '#FAF9F6',
      },
      fontFamily: { sans: ['var(--font-inter)', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgb(15 23 42 / 0.05), 0 4px 16px rgb(15 23 42 / 0.04)' },
    },
  },
  plugins: [require('@tailwindcss/forms')({ strategy: 'class' })],
};
