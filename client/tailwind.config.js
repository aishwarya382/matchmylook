/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ivory: '#FAF8F5',
        sand: '#F3EFE9',
        espresso: '#1C1917',
        terracotta: '#B5654B',
        champagne: '#C49A6C',
      },
      boxShadow: {
        editorial: '0 10px 30px -12px rgba(28, 25, 23, 0.08)',
      },
    },
  },
  plugins: [],
};
