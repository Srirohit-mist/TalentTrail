/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#070C18',
          card: '#0D1527',
          surface: '#111C35',
          border: '#1C2B4D',
          borderHover: '#2A4073',
          subtle: '#091020',
        },
        cyber: {
          blue: '#3B82F6',
          cyan: '#06B6D4',
          teal: '#14B8A6',
          purple: '#8B5CF6',
          violet: '#A855F7',
          pink: '#EC4899',
          amber: '#F59E0B',
          emerald: '#10B981',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        neonCyan: '0 0 25px -4px rgba(6, 182, 212, 0.4)',
        neonBlue: '0 0 25px -4px rgba(59, 130, 246, 0.4)',
        neonPurple: '0 0 25px -4px rgba(139, 92, 246, 0.4)',
        futuristic: '0 10px 40px -10px rgba(0, 0, 0, 0.7)',
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      }
    },
  },
  plugins: [],
}
