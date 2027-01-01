/**
 * Shared contracts for Neo Studio Platform.
 *
 * Zod schemas, money helpers, pagination and problem+json types used across
 * services and clients. Pure TS with no framework or ORM imports (ADR-0017).
 */
import { z } from "zod";
import { Decimal } from "decimal.js";

/** RFC 9457 problem+json body. */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code: string;
}

/** Build a deterministic problem+json body (RFC 9457) without leaking internals. */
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

/** Zod schema for RFC 9457 problem+json bodies. */
export const ProblemDetailsSchema = z.object({
  type: z.string().url(),
  title: z.string().min(1),
  status: z.number().int().min(100).max(599),
  code: z.string().min(1),
  detail: z.string().optional(),
  instance: z.string().optional(),
});

/** Money represented as integer minor units (ADR-0013). */
export type Money = bigint;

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

/** Minor units per major unit (EGP piastres). */
export const MONEY_SCALE = 100;

/** Convert a numeric(19,4) major-unit value to Money (minor units) with half-up rounding (away from zero on halves).
 *  Uses decimal.js for exact arithmetic — never floating point. */
export function roundMoney(amount: number | string | Decimal): Money {
  const d = amount instanceof Decimal ? amount : new Decimal(amount);
  // major -> minor: multiply by scale, then half-up round to integer
  const minor = d.mul(MONEY_SCALE).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  return BigInt(minor.toFixed(0));
}

/** Convert a numeric(19,4) major-unit value to minor units string (for DB numeric(19,4) -> minor). */
export function majorToMinor(major: string | number | Decimal): string {
  const d = major instanceof Decimal ? major : new Decimal(major);
  const minor = d.mul(MONEY_SCALE).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  return minor.toFixed(0);
}

/** Convert minor units (Money/bigint) to a numeric(19,4) major-unit string. */
export function minorToMajor(minor: bigint | string): string {
  const d = new Decimal(minor.toString()).div(MONEY_SCALE);
  return d.toFixed(4);
}

/** Zod schema for Money (integer string of minor units). */
export const MoneySchema = z
  .string()
  .regex(/^-?\d+$/, "Money must be an integer string of minor units")
  .transform((val) => BigInt(val));

/** A UUIDv7 identifier. */
export type Id = string;

/** UUIDv7 regular expression (lowercase canonical form). */
const UUIDV7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Zod schema for UUIDv7 ids (version 7, RFC 9562). Validates both version nibble (7) and variant bits (10xx). */
export const IdSchema = z
  .string()
  .regex(UUIDV7_REGEX, "Id must be a canonical lowercase UUIDv7")
  .refine((val) => val.charAt(14) === "7", {
    message: "Id must be a UUIDv7 (version nibble = 7)",
  })
  .refine((val) => "89ab".includes(val.charAt(19)), {
    message: "Id must be a UUIDv7 (variant bits = 10xx)",
  });

/** Default page size for cursor pagination. */
export const DEFAULT_LIMIT = 20;

/** Maximum page size for cursor pagination. */
export const MAX_LIMIT = 100;

/** Cursor-paginated output. */
export interface CursorPaginationOutput<T> {
  readonly data: ReadonlyArray<T>;
  readonly next_cursor: string | null;
  readonly has_more: boolean;
}

/** Validate that a cursor is an opaque base64-encoded non-negative integer offset. */
function isValidCursor(value: string): boolean {
  try {
    const decoded = atob(value);
    if (!/^\d+$/.test(decoded)) return false;
    return Number(decoded) >= 0;
  } catch {
    return false;
  }
}

/** Zod schema for cursor-pagination input. */
export const CursorPaginationInputSchema = z.object({
  cursor: z.string().refine(isValidCursor, "Invalid cursor").optional(),
  limit: z.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

/** Build a cursor-paginated result from items, input and total count. */
export function paginateCursor<T>(
  items: ReadonlyArray<T>,
  input: { readonly cursor?: string; readonly limit?: number },
  total: number,
): CursorPaginationOutput<T> {
  const { cursor, limit } = CursorPaginationInputSchema.parse(input);
  let offset = 0;
  if (cursor !== undefined) {
    offset = Number(atob(cursor));
  }
  const data = items.slice(offset, offset + limit);
  const nextOffset = offset + limit;
  // has_more is true only when a full page came back AND there is still data after it.
  // An empty page (offset past the end of a short/stale result set) must never set
  // has_more, otherwise a client looping on the cursor never terminates.
  const hasMore = data.length === limit && nextOffset < total;
  const next_cursor = hasMore ? btoa(String(nextOffset)) : null;
  return { data, next_cursor, has_more: hasMore };
}

/** A contract reference (opaque string). */
export type Contract = string;

/** Zod schema for contract references. */
export const ContractSchema = z.string().min(1);
