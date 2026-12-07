/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFFBF0',
        ink: '#000000',
        sun: '#FFD93D',
        rose: '#FF6B9D',
        mint: '#6BCB77',
        sky: '#4D96FF',
        grape: '#B692F6',
        miss: '#C9C5BA',
      },
      fontFamily: { sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'] },
      borderWidth: { 3: '3px' },
      boxShadow: {
        hard: '4px 4px 0 #000',
        'hard-sm': '2px 2px 0 #000',
        'hard-lg': '6px 6px 0 #000',
      },
    },
  },
  plugins: [],
};
