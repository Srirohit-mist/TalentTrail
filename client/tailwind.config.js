import plugin from 'tailwindcss/plugin';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        hand: ['Caveat', 'cursive'],
      },
      colors: {
        slate: {
          50: '#FFFBF4',
          100: '#FFF4E4',
          200: '#241C40',
          300: '#352D52',
          400: '#4A4363',
          500: '#6E6787',
          600: '#4A4363',
          700: '#352D52',
          800: '#241C40',
          900: '#1B1433',
          950: '#1B1433',
        },
        aurora: {
          bg: '#FFF4E4',
          surface: '#FFFBF4',
          primary: '#6C47FF',
          secondary: '#FF5EA8',
          accent: '#FFCB3D',
          text: '#1B1433',
          success: '#1FA97A',
          warning: '#E08A00',
          error: '#E8364B',
        },
      },
      boxShadow: {
        sticker: '5px 5px 0 #1B1433',
        'sticker-sm': '3px 3px 0 #1B1433',
        'sticker-lg': '8px 8px 0 #1B1433',
      },
      animation: {
        float: 'floatY 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
        'spin-slow': 'spinSlow 24s linear infinite',
        'pop-in': 'popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
      },
      keyframes: {
        floatY: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        spinSlow: {
          to: { transform: 'rotate(360deg)' },
        },
        popIn: {
          from: { opacity: '0', transform: 'translateY(22px) scale(0.94)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [
    plugin(function ({ addVariant }) {
      addVariant('light', 'html.light &');
    }),
  ],
};
