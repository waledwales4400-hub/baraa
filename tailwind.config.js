/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Tajawal', 'system-ui', 'sans-serif'],
        display: ['Cairo', 'Tajawal', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#05090f',
          900: '#080d16',
          850: '#0c1120',
          800: '#101828',
          750: '#161f30',
          700: '#1d2840',
          600: '#253352',
        },
        neon: {
          orange: '#ff7a18',
          amber: '#ffb020',
          green: '#22e58a',
          cyan: '#22d3ee',
        },
      },
      boxShadow: {
        'neon-orange': '0 0 0 1px rgba(255,122,24,.3),0 0 20px -3px rgba(255,122,24,.5)',
        'neon-green': '0 0 0 1px rgba(34,229,138,.3),0 0 20px -3px rgba(34,229,138,.4)',
        card: '0 8px 32px -8px rgba(0,0,0,.7)',
        drawer: '4px 0 40px -4px rgba(0,0,0,.8)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideInLeft: { '0%': { transform: 'translateX(100%)' }, '100%': { transform: 'translateX(0)' } },
        pulseGlow: { '0%,100%': { opacity: '.7' }, '50%': { opacity: '1' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: {
        fadeUp: 'fadeUp .3s ease-out both',
        slideInLeft: 'slideInLeft .3s cubic-bezier(.22,.61,.36,1)',
        pulseGlow: 'pulseGlow 2.5s ease-in-out infinite',
        marquee: 'marquee 20s linear infinite',
      },
    },
  },
  plugins: [],
};
