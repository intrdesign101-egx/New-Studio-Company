/**
 * NativeWind tokens + primitives for mobile (Expo 58 / React Native 0.89).
 *
 * Restyle point for L1 UI (mobile apps). Re-exports RTL helpers from
 * `@neo-studio/i18n` so both web and native share one source of truth for
 * logical CSS properties (start/end — never ml/pl).
 */

import type { ViewStyle } from "react-native";

import { rtl, cnRtl } from "@neo-studio/i18n";

export { neoColors, neoRadius, neoSpace } from "./tokens";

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

export { Button, Input, Select, Card, Table } from "./controls";
export { Modal, Toast, EmptyState, ErrorState, Skeleton } from "./feedback";
