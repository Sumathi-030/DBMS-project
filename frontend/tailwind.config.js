// Every colour comes from a CSS variable in src/index.css.
// To re-skin the app, change the variables there and leave this file alone.
const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: c('ink'), // navy: text and primary buttons
        paper: c('paper'), // lavender page background
        surface: c('surface'), // white cards and inputs
        lilac: { 50: c('lilac-50'), 100: c('lilac-100'), 200: c('lilac-200'), 600: c('lilac-600') },
        moss: { 100: c('moss-100'), 200: c('moss-200'), 500: c('moss-500'), 600: c('moss-600') }, // green: done, verified
        tide: { 50: c('tide-50'), 100: c('tide-100'), 600: c('tide-600'), 700: c('tide-700') }, // blue: info, links
        clay: { 100: c('clay-100'), 200: c('clay-200'), 500: c('clay-500'), 700: c('clay-700') }, // red: mismatch, errors
        honey: { 100: c('honey-100'), 200: c('honey-200'), 700: c('honey-700') }, // yellow: notices
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        lift: '0 1px 0 rgb(var(--ink) / 0.06), 0 10px 24px -12px rgb(var(--ink) / 0.35)',
      },
    },
  },
  plugins: [],
};
