/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: {
          50: '#fcfbf9',
          100: '#f8f6f0',
          200: '#efece3',
          300: '#ded9cc',
          400: '#c5bfae',
          500: '#a39b88',
        },
        navy: {
          800: '#14233c',
          900: '#0f1e36',
          950: '#091322',
        },
        study: {
          teal: {
            DEFAULT: '#0f766e',
            light: '#14b8a6',
            dark: '#115e59',
            surface: '#f0fdfa',
            border: '#99f6e4',
          },
          amber: {
            DEFAULT: '#d97706',
            light: '#f59e0b',
            dark: '#b45309',
            surface: '#fffbeb',
            border: '#fde68a',
          },
          blue: {
            DEFAULT: '#1d4ed8',
            surface: '#eff6ff',
            border: '#bfdbfe',
          },
          purple: {
            DEFAULT: '#6b21a8',
            surface: '#faf5ff',
            border: '#e9d5ff',
          }
        }
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', '"Times New Roman"', 'Times', 'serif'],
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
