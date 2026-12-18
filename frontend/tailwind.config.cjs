/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        brand: {
          50: '#F2F1FE',
          100: '#E8E6FD',
          200: '#D3CEFB',
          300: '#B4ACF7',
          400: '#8D82F1',
          500: '#6C5FEC',
          600: '#5146E5',
          700: '#4338C7',
          800: '#372FA2',
          900: '#2D2781',
          950: '#1C184F',
        },
        ink: {
          DEFAULT: '#172033',
          50: '#F5F6F8',
          100: '#E9EBF0',
          200: '#D3D7E0',
          300: '#AEB5C4',
          400: '#7E88A0',
          500: '#5B6580',
          600: '#454E66',
          700: '#363D51',
          800: '#242A3A',
          900: '#172033',
          950: '#0D1320',
        },
        muted: '#64748B',
        line: '#E5E7EB',
        canvas: '#F7F8FA',
        success: '#16A34A',
        danger: '#DC2626',
        warning: '#D97706',
        info: '#2563EB',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(16, 24, 40, 0.04)',
        raised: '0 1px 3px 0 rgba(16, 24, 40, 0.08), 0 1px 2px -1px rgba(16, 24, 40, 0.06)',
        pop: '0 12px 32px -8px rgba(16, 24, 40, 0.16)',
        focus: '0 0 0 3px rgba(81, 70, 229, 0.16)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(12px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.18s ease-out',
        'slide-up': 'slide-up 0.22s ease-out',
        'slide-in-right': 'slide-in-right 0.22s ease-out',
        wave: 'wave 1s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 1.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
