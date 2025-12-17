/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        perfect: '#22c55e',
        flyable: '#3b82f6',
        marginal: '#f59e0b',
        avoid: '#ef4444',
      },
    },
  },
  plugins: [],
};
