/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        arena: {
          black: '#070709',      // Deep 3D space black
          card: '#111116',       // Glassmorphic dark card
          border: '#272732',     // Subtle border
          pink: '#F472B6',       // Primary Light Pink accent
          pinkSoft: '#FBCFE8',   // Soft glowing pink text
          orange: '#F97316',     // Vibrant Orange CTA buttons
          orangeHover: '#EA580C' // Button hover state
        }
      },
      boxShadow: {
        'pink-glow': '0 0 25px rgba(244, 114, 182, 0.25)',
        'orange-glow': '0 0 20px rgba(249, 115, 22, 0.45)',
      }
    },
  },
  plugins: [],
}
