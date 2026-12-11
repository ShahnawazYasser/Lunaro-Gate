import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/renderer/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B1929',
        surface: '#16293D',
        border: 'rgba(200,212,224,0.12)',
        gold: '#C9A84C',
        textPri: '#E8EFF5',
        textSec: '#8A9BAD',
        success: '#4AC47A',
        danger: '#C45A4A',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '15%, 55%': { transform: 'translateX(-14px)' },
          '35%, 75%': { transform: 'translateX(14px)' },
        },
      },
      animation: {
        shake: 'shake 0.5s ease-in-out',
      },
    },
  },
  plugins: [],
};

export default config;
