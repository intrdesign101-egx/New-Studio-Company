/** Neo design tokens for mobile: mirrors the web Tailwind preset. */
export const neoColors = {
  neutral: {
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
  danger: { 500: "#ef4444", 600: "#dc2626" },
  white: "#ffffff",
} as const;

export const neoSpace = { sm: 8, md: 12, lg: 24 } as const;
export const neoRadius = 8;
