/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#209D50',
        secondary: '#1a5632',
        accent: '#F4C430',
      },
    },
  },
  plugins: [],
}
