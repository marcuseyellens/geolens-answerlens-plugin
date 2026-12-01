/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './popup.html', './options.html', './preview.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#1E40AF', light: '#3B82F6' },
        cta: '#F59E0B',
        surface: '#FFFFFF',
        ink: '#1E3A8A',
        muted: '#64748B',
        good: '#22C55E',
        warn: '#F59E0B',
        bad: '#EF4444',
        unknown: '#94A3B8',
        darkbg: '#0F172A',
        darksurface: '#1E293B',
      },
      fontFamily: {
        sans: ['Fira Sans', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
      borderRadius: { card: '12px', tight: '6px' },
    },
  },
  plugins: [],
};
