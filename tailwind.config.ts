import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#04111D', 800: '#071C2B', 700: '#0A3440', 600: '#123F4A' },
        cyan: { DEFAULT: '#54DFF2' },
        aqua: { DEFAULT: '#54E5D0' },
        ice: { DEFAULT: '#B6F4FF' },
        violet: { DEFAULT: '#9B8CFF' },
        ink: '#F1F5F9',
        muted: '#9AAAC0',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(85,217,245,0.45)',
        'glow-violet': '0 0 24px -4px rgba(155,140,255,0.45)',
      },
    },
  },
  plugins: [],
};
export default config;
