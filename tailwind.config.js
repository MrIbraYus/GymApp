const c = (v) => `rgb(var(--${v}) / <alpha-value>)`
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'), surface: c('surface'), surface2: c('surface2'), forest: c('forest'),
        ink: c('ink'), muted: c('muted'), accent: c('accent'), 'accent-ink': c('accent-ink'),
        'on-accent': c('on-accent'), danger: c('danger'), warn: c('warn'),
      },
      borderColor: { DEFAULT: 'rgb(var(--line) / var(--line-a))' },
      fontFamily: { sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'] },
      borderRadius: { card: '24px', pill: '999px' },
      boxShadow: { card: 'var(--shadow-card)', glow: 'var(--shadow-glow)' },
    },
  },
  plugins: [],
}
