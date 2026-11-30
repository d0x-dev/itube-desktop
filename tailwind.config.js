/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,html}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#ff0033',
          hover: '#ff3355',
          dark: '#cc0029',
        },
        surface: {
          DEFAULT: '#08080a',
          card: '#121216',
          subtle: '#18181f',
          sidebar: '#0b0b0e',
          border: 'rgba(255, 255, 255, 0.08)',
        }
      }
    },
  },
  plugins: [],
}
