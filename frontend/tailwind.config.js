/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors:{

     
      lavender:{
          50: "#f8f7ff",
          100: "#f0edff",
          200: "#e3ddff",
          300: "#c9bbff",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
      }
       },
       boxShadow:{
        soft:"0 4px 24px rgba(91, 74, 160, 0.08)"
       }
    },
  },
  plugins: [],
};