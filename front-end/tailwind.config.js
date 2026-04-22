/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Vibrant Modern Palette
        primary: {
          50: '#EFFAF5',
          100: '#D1F0E5',
          200: '#A3E1CC',
          300: '#76D2B3',
          400: '#48C39A',
          500: '#00A67E',  // Vibrant teal-green
          600: '#008566',
          700: '#00644D',
          800: '#004233',
          900: '#00211A',
        },
        accent: {
          50: '#FFF5F0',
          100: '#FFE6D9',
          200: '#FFCCB3',
          300: '#FFB38C',
          400: '#FF9966',
          500: '#FF6B35',  // Vibrant coral-orange
          600: '#E5552A',
          700: '#CC3F1F',
          800: '#992914',
          900: '#66140A',
        },
        energy: {
          50: '#FDF8F0',
          100: '#FAEDD9',
          200: '#F5DBB3',
          300: '#F0C98C',
          400: '#EBB766',
          500: '#E6A540',  // Warm energetic gold
          600: '#CC8E33',
          700: '#B37726',
          800: '#995F1A',
          900: '#80480D',
        },
        // Clean neutrals
        light: {
          50: '#FFFFFF',
          100: '#F8FAFC',
          200: '#F1F5F9',
          300: '#E2E8F0',
          400: '#CBD5E1',
          500: '#94A3B8',
        },
        dark: {
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        // Semantic
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
        info: '#3B82F6',
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'display': ['"Clash Display"', 'Inter', 'sans-serif'],
        'amharic': ['"Noto Sans Ethiopic"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 4px 6px -2px rgba(0, 0, 0, 0.05), 0 10px 15px -3px rgba(0, 0, 0, 0.05)',
        'vibrant': '0 10px 30px -5px rgba(0, 166, 126, 0.15)',
        'glow': '0 0 20px rgba(255, 107, 53, 0.2)',
        'elevated': '0 20px 40px -8px rgba(0, 0, 0, 0.1)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-pattern': 'linear-gradient(135deg, #00A67E 0%, #008566 50%, #00644D 100%)',
        'accent-gradient': 'linear-gradient(135deg, #FF6B35 0%, #E6A540 100%)',
        'light-gradient': 'linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-up': 'slide-up 0.5s ease-out',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        'slide-up': {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}