/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Outfit"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#0a0907',
          900: '#12100c',
          850: '#17140f',
          800: '#1e1a13',
          700: '#2d271c',
        },
        gold: {
          200: '#fae0a0',
          300: '#f8cc6e',
          400: '#f5b841',
          500: '#e5a224',
          600: '#c98613',
        },
        pitch: {
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
        },
      },
      boxShadow: {
        gold: '0 0 28px -10px rgba(245, 184, 65, 0.35)',
        dock: '0 14px 40px -10px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};
