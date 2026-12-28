/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B1437',
        sub: '#56607F',
        line: '#E7E9F3',
        brand: '#3B4FE4',
        income: '#2F43D6',
        mist: '#F1F2FA',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
    },
  },
};
