/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['"Playfair Display"', 'serif'],
      },
      colors: {
        pharma: {
          900: '#122a22',
          800: '#194034',
          700: '#235949',
          100: '#e8f3ef',
        },
        surface: '#f8f9fa',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'glow': '0 0 15px rgba(52, 211, 153, 0.3)',
      },
      keyframes: {
        scan: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(450px)' },
        }
      },
      animation: {
        scan: 'scan 3s ease-in-out infinite',
      }
    },
  },
  plugins: [],
}