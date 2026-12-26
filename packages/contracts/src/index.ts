export type Contract = string;

/** Money represented as integer minor units (ADR-0013). */
export type Money = bigint;

/** RFC 9457 problem+json body. */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code: string;
}

export function problemJson(
  status: number,
  code: string,
  title: string,
  options: { readonly detail?: string; readonly instance?: string } = {},
): ProblemDetails {
  const base: ProblemDetails = { type: "about:blank", title, status, code };
  if (options.detail === undefined && options.instance === undefined) return base;
  return {
    ...base,
    ...(options.instance === undefined ? {} : { instance: options.instance }),
    ...(options.detail === undefined ? {} : { detail: options.detail }),
  };
}

/** Parse a Money value from a numeric string (minor units). */
export function parseMoney(input: string): Money {
  if (!/^-?\d+$/.test(input)) {
    throw new Error("Money must be an integer string of minor units");
  }
  return BigInt(input);
}

/** Format a Money value as a string of minor units. */
export function formatMoney(m: Money): string {
  return m.toString();
}
