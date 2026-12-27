/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Exact Figma Design System Tokens ("Expense management app UI kit")
        brand: {
          DEFAULT: "#0E33F3",
          active: "#1262FB",
          cyan: "#2FDAFF",
          indigo: "#2F51FF",
          focus: "#37ABFF",
          glow: "#1D41F9",
        },
        day: {
          0: "#FFFFFF",
          50: "#FAFAFB",
          100: "#F5F6F7",
          200: "#EBEEF0",
          300: "#DCDFE3",
          400: "#B0B8BF",
          500: "#9BA1A8",
          600: "#6B7580",
          700: "#3E4C59",
          800: "#242D35",
          900: "#1F2933",
          1000: "#0F1B26",
        },
        night: {
          canvas: "#242D35",
          surface: "#0F1B26",
          elevated: "#182634",
          tile: "#3E4C59",
          border: "#32414F",
          ink: "#F5F6F7",
          muted: "#B0B8BF",
          subtle: "#9BA1A8",
        },
        system: {
          red: "#EF4E4E",
          blue: "#37ABFF",
          green: "#12B76A",
          amber: "#F79009",
        },
      },
      borderRadius: {
        "DEFAULT": "0.5rem",
        "10": "10px",
        "12": "12px",
        "14": "14px",
        "16": "16px",
        "20": "20px",
        "24": "24px",
        "sheet": "24px",
        "full": "9999px",
      },
      boxShadow: {
        "monex-card": "0px 8px 32px rgba(29, 58, 88, 0.12)",
        "monex-card-sm": "0px 4px 20px rgba(29, 58, 88, 0.08)",
        "monex-dark": "0px 8px 32px rgba(11, 20, 29, 0.55)",
        "monex-brand": "0px 12px 24px -4px rgba(29, 65, 249, 0.36)",
        "monex-fab": "0px 6px 24px 0px rgba(18, 98, 251, 0.42)",
        "monex-focus": "0px 0px 0px 2px rgba(24, 144, 255, 0.22)",
        "monex-nav": "0px -8px 40px rgba(29, 58, 88, 0.09)",
      },
      fontFamily: {
        sans: ["'Inter'", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
    },
  },
  plugins: [],
};
