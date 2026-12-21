/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        swiggy: {
          50: '#FFF4EB',
          100: '#FFE4CE',
          200: '#FFC599',
          500: '#FC8019',
          600: '#E56D08',
          700: '#C45904',
        },
        brandGreen: {
          DEFAULT: '#1BA672',
          dark: '#14845A',
          soft: '#E8F7F0',
        },
        ink: '#02060C',
        slateInk: '#3D4152',
        canvas: '#F5F6F8',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 14px rgba(2, 6, 12, 0.06)',
        hover: '0 14px 32px rgba(2, 6, 12, 0.12)',
        float: '0 10px 30px rgba(2, 6, 12, 0.18)',
      },
    },
  },
  plugins: [],
};
