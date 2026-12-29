/**
 * RTL helpers for logical CSS properties.
 *
 * start/end are abstract directions. They map to CSS logical properties
 * (margin-start = ms-*, margin-end = me-*) which are direction-independent:
 * the same class works in LTR and RTL. Never emit directional ml/pl.
 */
const LOGICAL: Record<string, string> = {
  start: "ms",
  end: "me",
  "margin-start": "ms",
  "margin-end": "me",
} as const;

/** Map a logical direction to its CSS logical-property class token. */
export function rtl(dir: string): string {
  const result = LOGICAL[dir];
  if (result === undefined) {
    throw new Error(`Invalid rtl dir: ${dir}`);
  }
  return result;
}

/**
 * Conditional class builder: joins classes into a single string.
 */
export function cnRtl(...classes: (string | boolean | undefined | null)[]): string {
  return classes
    .filter((c): c is string => typeof c === "string")
    .map(String)
    .join(" ");
}
