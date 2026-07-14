import type { Config } from 'tailwindcss'

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#0B1020',
          dark: '#0B1020',
          light: '#F7F7FB',
        },
        surface: {
          DEFAULT: '#171C30',
          dark: '#171C30',
          light: '#FFFFFF',
        },
        accent: {
          purple: '#7C3AED',
          cyan: '#06B6D4',
          pink: '#EC4899',
          yellow: '#FACC15',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'glow-purple': '0 0 40px rgba(124,58,237,0.4)',
        'glow-cyan': '0 0 40px rgba(6,182,212,0.4)',
        'glow-pink': '0 0 40px rgba(236,72,153,0.4)',
        'glow-yellow': '0 0 40px rgba(250,204,21,0.4)',
        'glow-sm': '0 0 20px rgba(124,58,237,0.3)',
        soft: '0 8px 30px rgba(0,0,0,0.08)',
      },
      backgroundImage: {
        'gradient-purple-pink': 'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)',
        'gradient-purple-cyan': 'linear-gradient(135deg, #7C3AED 0%, #06B6D4 100%)',
        'gradient-hero': 'radial-gradient(circle at 20% 20%, rgba(124,58,237,0.35), transparent 40%), radial-gradient(circle at 80% 30%, rgba(6,182,212,0.3), transparent 40%), radial-gradient(circle at 50% 80%, rgba(236,72,153,0.3), transparent 40%)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px) translateX(0px)' },
          '50%': { transform: 'translateY(-20px) translateX(10px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-30px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        'gradient-move': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.85)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        shimmer: 'shimmer 2s infinite linear',
        float: 'float 8s ease-in-out infinite',
        'float-slow': 'float-slow 12s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 2.4s ease-in-out infinite',
        'gradient-move': 'gradient-move 6s ease infinite',
        'fade-in-up': 'fade-in-up 0.5s ease-out both',
        'pop-in': 'pop-in 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
      },
      backgroundSize: {
        '200%': '200% 200%',
      },
    },
  },
  plugins: [],
} satisfies Config
