/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Fresh outfield greens
        pitch: {
          50: '#f2fbf4',
          100: '#e0f6e5',
          200: '#c2eccc',
          300: '#93dba6',
          400: '#5cc278',
          500: '#36a857',
          600: '#268a44',
          700: '#216d39',
          800: '#1e5730',
          900: '#1a4829',
          950: '#0a2615',
        },
        // Stadium-at-night darks
        night: {
          700: '#1b3a2c',
          800: '#122a1f',
          900: '#0b1d15',
          950: '#061209',
        },
        // Leather cricket-ball reds
        leather: {
          300: '#f0a195',
          400: '#e2604c',
          500: '#c93b2b',
          600: '#a82a1d',
          700: '#8a2015',
        },
        // Trophy golds
        gold: {
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
        },
        cream: '#faf7ef',
      },
      fontFamily: {
        sans: ['Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        score: ['"Chakra Petch"', 'ui-monospace', 'Consolas', 'monospace'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      keyframes: {
        'ball-bounce': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-32%)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(.55)', opacity: '0' },
          '75%': { transform: 'scale(1.07)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'rise-in': {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
        'confetti-fall': {
          '0%': { transform: 'translateY(-8px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(130px) rotate(540deg)', opacity: '0' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '.72' },
        },
      },
      animation: {
        'ball-bounce': 'ball-bounce 1.15s cubic-bezier(.45,.05,.55,.95) infinite',
        'pop-in': 'pop-in .35s ease-out both',
        'rise-in': 'rise-in .4s ease-out both',
        'spin-slow': 'spin-slow 8s linear infinite',
        'confetti-fall': 'confetti-fall .95s ease-in forwards',
        'glow-pulse': 'glow-pulse 2.4s ease-in-out infinite',
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,40,24,.06), 0 10px 28px -14px rgba(16,40,24,.28)',
        glow: '0 0 22px rgba(54,168,87,.38)',
      },
    },
  },
  plugins: [],
};
