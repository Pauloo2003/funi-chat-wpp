/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{vue,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0b1220",
        panel: "#121b2e",
        accent: "#f59e0b",
        ink: "#dbe4ff"
      },
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "sans-serif"],
        display: ["Sora", "Segoe UI", "sans-serif"]
      },
      boxShadow: {
        soft: "0 10px 40px rgba(0,0,0,0.35)"
      }
    }
  },
  plugins: []
};
