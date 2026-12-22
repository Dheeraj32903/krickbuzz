/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        stadium: {
          900: '#0b1220',
          800: '#111b2e',
          700: '#1b2840',
        },
      },
    },
  },
  plugins: [],
};
