/**
 * NativeWind tokens + primitives for mobile (Expo 58 / React Native 0.89).
 *
 * Restyle point for L1 UI (mobile apps). Re-exports RTL helpers from
 * `@neo-studio/i18n` so both web and native share one source of truth for
 * logical CSS properties (start/end — never ml/pl).
 */

import type { ViewStyle } from "react-native";

import { rtl, cnRtl } from "@neo-studio/i18n";

/** Neo design tokens for mobile — mirrors the web Tailwind palette. */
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
} as const;

/**
 * Map a logical margin/padding direction to a React Native style key.
 * Never emits directional ml/pl — uses start/end driven by locale (dir).
 */
export function logicalMargin(dir: "start" | "end", value: number): Partial<ViewStyle> {
  return dir === "start" ? { marginStart: value } : { marginEnd: value };
}

export function logicalPadding(dir: "start" | "end", value: number): Partial<ViewStyle> {
  return dir === "start" ? { paddingStart: value } : { paddingEnd: value };
}

/** Build a ViewStyle with logical spacing in the given direction. */
export function logicalSpace(
  dir: "start" | "end",
  { margin, padding }: { margin?: number; padding?: number },
): Partial<ViewStyle> {
  const style: Partial<ViewStyle> = {};
  if (margin !== undefined) {
    Object.assign(style, logicalMargin(dir, margin));
  }
  if (padding !== undefined) {
    Object.assign(style, logicalPadding(dir, padding));
  }
  return style;
}

export { rtl, cnRtl };

export type { ViewStyle };
