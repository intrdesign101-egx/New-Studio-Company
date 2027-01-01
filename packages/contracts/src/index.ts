/**
 * Shared contracts for Neo Studio Platform.
 *
 * Zod schemas, money helpers, pagination and problem+json types used across
 * services and clients. Pure TS with no framework or ORM imports (ADR-0017).
 */
import { z } from "zod";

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

/** Round a monetary amount to minor units using half-up rounding (away from zero on halves). */
export function roundMoney(amount: number): Money {
  const abs = Math.abs(amount);
  const floor = Math.floor(abs);
  const frac = abs - floor;
  let rounded: number;
  if (frac >= 0.5) {
    rounded = floor + 1;
  } else {
    rounded = floor;
  }
  return BigInt(amount < 0 ? -rounded : rounded);
}

/** Zod schema for Money (integer string of minor units). */
export const MoneySchema = z
  .string()
  .regex(/^-?\d+$/, "Money must be an integer string of minor units")
  .transform((val) => BigInt(val));

/** A UUIDv7 identifier. */
export type Id = string;

/** Zod schema for UUIDv7 ids (version 7). */
export const IdSchema = z.string().uuid();

/** Pagination input for list endpoints. */
export interface PaginationInput {
  readonly page?: number;
  readonly pageSize?: number;
}

/** Pagination output for list endpoints. */
export interface PaginationOutput<T> {
  readonly items: ReadonlyArray<T>;
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

/** Zod schema for pagination input. */
export const PaginationInputSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

/** Zod schema for pagination output. */
export const PaginationOutputSchema = <T>(
  itemSchema: z.ZodType<T>,
): z.ZodType<PaginationOutput<T>> =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int().min(0),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1).max(100),
    totalPages: z.number().int().min(0),
  });

/** Build a paginated result from items and total count. */
export function paginate<T>(
  items: ReadonlyArray<T>,
  total: number,
  input: PaginationInput,
): PaginationOutput<T> {
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 20;
  const totalPages = Math.ceil(total / pageSize);
  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}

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

/** Zod schema for cursor-pagination input. */
export const CursorPaginationInputSchema = z.object({
  cursor: z.string().optional(),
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
    offset = Number(Buffer.from(cursor, "base64").toString("utf8"));
  }
  const data = items.slice(offset, offset + limit);
  const nextOffset = offset + limit;
  const next_cursor =
    nextOffset < total ? Buffer.from(String(nextOffset), "utf8").toString("base64") : null;
  return { data, next_cursor, has_more: nextOffset < total };
}

/** A contract reference (opaque string). */
export type Contract = string;

/** Zod schema for contract references. */
export const ContractSchema = z.string().min(1);
