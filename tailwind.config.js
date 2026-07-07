/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: { center: true },
    extend: {
      colors: {
        ink: {
          950: '#0d0e0c',   // 主背景墨黑
          900: '#131410',
          850: '#1a1b16',
          800: '#22231d',
          700: '#2d2e26',
          600: '#3a3b32',
          500: '#4a4b40',
        },
        vermilion: {
          DEFAULT: '#c8362b',   // 朱砂红（红方棋子）
          dark: '#9c2820',
          light: '#e85a4f',
        },
        gold: {
          DEFAULT: '#c9a86a',   // 古金
          dark: '#8b6f47',
          light: '#e2c893',
        },
        jade: {
          DEFAULT: '#3d8a6e',   // 翡翠绿
          dark: '#2a6450',
          light: '#5fa889',
        },
        paper: {
          DEFAULT: '#e8dcc4',   // 宣纸色
          dark: '#c4b393',
        },
      },
      fontFamily: {
        brush: ['"Ma Shan Zheng"', 'cursive'],         // 毛笔楷书 - 棋子
        title: ['"ZCOOL XiaoWei"', 'serif'],           // 标题
        body: ['"Noto Serif SC"', 'serif'],            // 正文
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'piece-red': '0 2px 0 #6e1a13, 0 4px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,200,180,0.3)',
        'piece-black': '0 2px 0 #000, 0 4px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(120,120,120,0.3)',
        'gold-glow': '0 0 12px rgba(201,168,106,0.4)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-gold': 'pulseGold 2s ease-in-out infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 8px rgba(201,168,106,0.3)' },
          '50%': { boxShadow: '0 0 18px rgba(201,168,106,0.7)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      },
    },
  },
  plugins: [],
};
