/**
 * RTL helpers for logical CSS properties.
 */
export function rtl(dir: string): string {
  const valid = ["start", "end", "margin-start", "margin-end"];
  if (!valid.includes(dir)) {
    throw new Error(`Invalid rtl dir: ${dir}`);
  }

  const dirAttr = typeof document !== "undefined" && document.documentElement.getAttribute("dir");
  const isRtl = dirAttr === "rtl";
  return isRtl ? `${dir}-right` : `${dir}-left`;
}

/**
 * Conditional class builder: joins classes into a single string.
 */
export function cnRtl(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).map(String).join(" ");
}
