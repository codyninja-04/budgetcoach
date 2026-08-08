import type { Config } from 'tailwindcss';

// BudgetCoach should feel like a friendly chat app about money, not a spreadsheet.
// The palette leans on soft mint backgrounds and a confident emerald for anything
// that stands for money and growth. The loud colours (red, amber, green) only ever
// carry budget meaning, so a glance tells you whether you are on track or not.
// Every value mirrors the CSS variables in app/globals.css so each shade has a
// single source of truth.
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#F0FDF4',
        surface: '#FFFFFF',
        border: '#D1FAE5',
        primary: '#059669',
        'primary-dark': '#047857',
        ink: '#064E3B',
        muted: '#6B7280',
        'chat-user': '#DCF8C6',
        'chat-bot': '#FFFFFF',
        'over-budget': '#DC2626',
        'on-track': '#16A34A',
        warning: '#D97706',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
