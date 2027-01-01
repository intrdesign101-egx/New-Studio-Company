/**
 * Tailwind config for Neo Studio web UI.
 *
 * Design tokens use CSS variables driven by the config-typescript package.
 * RTL is driven by locale (ar/en) via dir="rtl" on <html>.
 * Logical CSS properties (start/end) are used — never ml/pl.
 */
export default {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx}", "./apps/erp-web/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        arabic: ["Cairo", "ui-serif", "serif"],
      },
      colors: {
        neo: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#1e293b",
          800: "#0f172a",
          900: "#020617",
        },
        neon: {
          50: "#ecfeff",
          300: "#67e8f9",
          400: "#22d3ee",
          500: "#06b6d4",
          600: "#0891b2",
          700: "#0e7490",
        },
      },
      borderRadius: {
        neo: "0.5rem",
      },
    },
  },
  plugins: [],
};
