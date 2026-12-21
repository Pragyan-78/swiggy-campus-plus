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
        ink: '#1C1C28',
        canvas: '#F6F7FA',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(28, 28, 40, 0.05)',
        hover: '0 10px 28px rgba(28, 28, 40, 0.10)',
      },
    },
  },
  plugins: [],
};
