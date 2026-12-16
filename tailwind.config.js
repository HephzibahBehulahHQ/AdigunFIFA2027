/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ps: {
          bg: '#0b0f1a',
          panel: '#111827',
          panel2: '#1a2233',
          accent: '#00a8ff',
          accent2: '#7c3aed',
          text: '#e5e7eb',
          muted: '#94a3b8',
          gold: '#fbbf24',
          silver: '#cbd5e1',
          bronze: '#b45309',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(0,168,255,0.35)',
        glow2: '0 0 40px rgba(124,58,237,0.35)',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 15px rgba(0,168,255,0.4)' },
          '50%': { boxShadow: '0 0 35px rgba(0,168,255,0.8)' },
        },
      },
      animation: {
        float: 'float 4s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
