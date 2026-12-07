/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        hand: ['"Caveat"', 'cursive'],
      },
      colors: {
        tomato: {
          50: '#FFF4F1',
          100: '#FFE4DC',
          400: '#EB5E46',
          500: '#E2462C',
          600: '#D8381E',
          700: '#A8240F',
          800: '#7D190A',
          900: '#531006',
        },
        basil: {
          50: '#EFF7F1',
          100: '#D9EBDD',
          500: '#4B915C',
          600: '#3F7D4E',
          700: '#2D5E39',
          800: '#1F4227',
        },
        cream: {
          50: '#FFFDF9',
          100: '#FFF8EE',
          200: '#F5E9D6',
          300: '#E8D6BA',
        },
        charcoal: {
          700: '#3D3B38',
          800: '#2B2A28',
          900: '#1A1917',
          950: '#0F0E0D',
        },
        mustard: {
          300: '#F8CE76',
          400: '#F5BF50',
          500: '#F2B134',
          600: '#D99416',
        },
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
    },
  },
  plugins: [],
};
