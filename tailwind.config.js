/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        ink: {
          50: '#f4f4f0',
          100: '#e8e8e0',
          200: '#d0cfc4',
          300: '#aeada0',
          400: '#8b8a7a',
          500: '#6d6c5e',
          600: '#56554a',
          700: '#44443b',
          750: '#3a3a32',
          800: '#2e2e28',
          850: '#252520',
          900: '#1a1a16',
          950: '#0f0f0d',
        },
        vermilion: {
          DEFAULT: '#c8362b',
          light: '#e85a4f',
          dark: '#8a251d',
        },
        gold: {
          DEFAULT: '#c9a86a',
          light: '#f0d79c',
          dark: '#9a7b3d',
        },
        jade: {
          DEFAULT: '#5fa889',
          light: '#7bc9a8',
          dark: '#3d7a61',
        },
        paper: '#f5f1e8',
      },
    },
  },
  plugins: [],
};
