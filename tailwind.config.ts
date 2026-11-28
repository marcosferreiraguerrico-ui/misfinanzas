import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#ecf7f1",
          100: "#d2ede0",
          200: "#a6dbc2",
          300: "#6fc29d",
          400: "#3ea677",
          500: "#1f8a5c",
          600: "#156f49",
          700: "#11593c",
          800: "#0e4730",
          900: "#0b3a28",
          950: "#062418",
        },
        expense: {
          50: "#fdf2f2",
          100: "#fbe3e3",
          500: "#e05252",
          600: "#c93f3f",
          700: "#a83232",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
