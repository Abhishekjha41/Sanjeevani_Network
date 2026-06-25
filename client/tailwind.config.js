/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sanjeevani: {
          50: '#eafaf3',
          100: '#cdf2e0',
          200: '#9ce4c2',
          300: '#5fcf9d',
          400: '#2fb67e',
          500: '#159a66',
          600: '#0c7c53',
          700: '#0a6244',
          800: '#0a4e38',
          900: '#08402f'
        },
        ink: {
          900: '#0b1f1a',
          800: '#102a23',
          700: '#16352c'
        }
      },
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(47,182,126,0.25), 0 12px 40px -12px rgba(21,154,102,0.45)'
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        pulseRing: { '0%': { boxShadow: '0 0 0 0 rgba(239,68,68,0.5)' }, '100%': { boxShadow: '0 0 0 14px rgba(239,68,68,0)' } }
      },
      animation: {
        float: 'float 5s ease-in-out infinite',
        pulseRing: 'pulseRing 1.6s ease-out infinite'
      }
    }
  },
  plugins: []
};
