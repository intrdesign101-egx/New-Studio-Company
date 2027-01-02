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
  readonly invalidParams?: ReadonlyArray<InvalidParam>;
}

export interface InvalidParam {
  readonly name: string;
  readonly reason: string;
}

/** `type` URIs from the errors catalogue in API_STANDARDS.md. */
const ERROR_TYPE_BASE = "https://api.neo-studio.com/errors/";
const ERROR_TYPES: Readonly<Record<number, string>> = {
  400: "invalid-input",
  401: "unauthenticated",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  422: "unprocessable",
  429: "too-many-requests",
  500: "internal",
};

/** Build a deterministic problem+json body (RFC 9457) without leaking internals. */
export function problemJson(
  status: number,
  code: string,
  title: string,
  options: {
    readonly detail?: string;
    readonly instance?: string;
    readonly invalidParams?: ReadonlyArray<InvalidParam>;
  } = {},
): ProblemDetails {
  const slug = ERROR_TYPES[status];
  const type = slug === undefined ? "about:blank" : `${ERROR_TYPE_BASE}${slug}`;
  return {
    type,
    title,
    status,
    code,
    ...(options.instance === undefined ? {} : { instance: options.instance }),
    ...(options.detail === undefined ? {} : { detail: options.detail }),
    ...(options.invalidParams === undefined ? {} : { invalidParams: options.invalidParams }),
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
  invalidParams: z.array(z.object({ name: z.string(), reason: z.string() })).optional(),
});

/** Body of `/health/live` and `/health/ready`. */
export const HealthStatusSchema = z.object({
  status: z.enum(["ok", "degraded", "unhealthy"]),
  version: z.string(),
  uptimeSeconds: z.number().int().min(0),
  checks: z.record(z.string(), z.enum(["ok", "degraded", "unhealthy"])),
});

/** Decimal string with at most 15 integer digits, so it fits `numeric(19,4)`. */
const MONEY_INPUT = /^-?\d{1,15}(\.\d{1,2})?$/;
const MONEY_LIMIT = new Decimal("1e15");

/** Money represented as an EGP-pounds decimal string with 2 decimal places (ADR-0013, owner-approved override). */
export type Money = string;

/** Parse a Money value from a decimal string (EGP pounds, 2 decimals). */
export function parseMoney(input: string): Money {
  if (!MONEY_INPUT.test(input)) {
    throw new Error("Money must be a decimal string in EGP pounds");
  }
  const d = new Decimal(input);
  return d.toFixed(MONEY_SCALE);
}

/** Format a Money value as a decimal string (EGP pounds, 2 decimals). */
export function formatMoney(m: Money): string {
  return parseMoney(m); // validates and returns canonical
}

/** Decimal places for money (EGP pounds). */
export const MONEY_SCALE = 2;

/** Round an amount to 2 decimal places using half-up (away from zero on halves). Returns a Money decimal string. */
export function roundMoney(amount: string | Decimal): Money {
  const d = amount instanceof Decimal ? amount : new Decimal(amount);
  const rounded = d.toDecimalPlaces(MONEY_SCALE, Decimal.ROUND_HALF_UP);
  if (!rounded.isFinite() || rounded.abs().gte(MONEY_LIMIT)) {
    throw new Error("Money amount is not finite or is out of range");
  }
  return rounded.toFixed(MONEY_SCALE);
}

/** Zod schema for Money (decimal string, 2 decimals). Rejects JS numbers. */
export const MoneySchema = z
  .string()
  .regex(MONEY_INPUT, "Money must be a decimal string in EGP pounds")
  .transform((val) => new Decimal(val).toFixed(MONEY_SCALE));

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
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
});

/** Build an offset-cursor page from rows fetched for it.
 *
 * The caller fetches `limit + 1` rows starting at
 * the cursor offset and passes them here. The extra row (if present) signals
 * `has_more`; it is never part of the returned page. This avoids the
 * offset-slicing bug where page 2+ returned an empty array because the slice
 * window was computed against the full collection instead of the fetched page.
 */
export function paginateCursor<T>(
  items: ReadonlyArray<T>,
  input: { readonly cursor?: string; readonly limit?: number },
  _total?: number,
): CursorPaginationOutput<T> {
  const { cursor, limit } = CursorPaginationInputSchema.parse(input);
  let offset = 0;
  if (cursor !== undefined) {
    offset = Number(atob(cursor));
  }
  const hasMore = items.length > limit;
  const data = items.slice(0, limit);
  const nextOffset = offset + data.length;
  const next_cursor = hasMore ? btoa(String(nextOffset)) : null;
  return { data, next_cursor, has_more: hasMore };
}

/** A contract reference (opaque string). */
export type Contract = string;

/** Zod schema for contract references. */
export const ContractSchema = z.string().min(1);
