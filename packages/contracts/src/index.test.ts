import { describe, expect, it } from "vitest";
import { Decimal } from "decimal.js";

import {
  problemJson,
  parseMoney,
  formatMoney,
  roundMoney,
  type Contract,
  type ProblemDetails,
  type Money,
  CursorPaginationInputSchema,
  paginateCursor,
  type CursorPaginationOutput,
  IdSchema,
  type Id,
  MoneySchema,
  ContractSchema,
  ProblemDetailsSchema,
  DEFAULT_LIMIT,
} from "./index.js";

describe("Contract type", () => {
  it("is a string type", () => {
    const c: Contract = "test-contract";
    expect(typeof c).toBe("string");
  });
});

describe("problemJson (RFC 9457)", () => {
  it("builds a minimal problem+json with type, title, status and code", () => {
    const body: ProblemDetails = problemJson(400, "VALIDATION_FAILED", "Validation Failed");

    expect(body).toEqual({
      type: "about:blank",
      title: "Validation Failed",
      status: 400,
      code: "VALIDATION_FAILED",
    });
  });

  it("omits detail and instance when none are supplied", () => {
    const body = problemJson(500, "INTERNAL_ERROR", "Internal Server Error");
    expect("detail" in body).toBe(false);
    expect("instance" in body).toBe(false);
  });

  it("includes detail when supplied", () => {
    const body = problemJson(400, "VALIDATION_FAILED", "Validation Failed", {
      detail: "Field amount must be positive",
    });
    expect(body.detail).toBe("Field amount must be positive");
    expect("instance" in body).toBe(false);
  });

  it("includes instance when supplied", () => {
    const body = problemJson(404, "NOT_FOUND", "Not Found", {
      instance: "/api/v1/projects/0190",
    });
    expect(body.instance).toBe("/api/v1/projects/0190");
    expect("detail" in body).toBe(false);
  });

  it("includes both detail and instance when both are supplied", () => {
    const body = problemJson(403, "FORBIDDEN", "Forbidden", {
      detail: "You are not the owner of this unit",
      instance: "/api/v1/units/0190",
    });
    expect(body.detail).toBe("You are not the owner of this unit");
    expect(body.instance).toBe("/api/v1/units/0190");
  });

  it("never includes internal-only keys regardless of inputs", () => {
    const body = problemJson(403, "FORBIDDEN", "Forbidden", {
      detail: "You are not the owner of this unit",
      instance: "/api/v1/units/0190",
    });
    const keys = Object.keys(body);
    for (const key of keys) {
      expect(key.toLowerCase()).not.toContain("stack");
      expect(key.toLowerCase()).not.toContain("token");
      expect(key.toLowerCase()).not.toContain("password");
    }
  });

  it("preserves the exact HTTP status", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 429, 500, 502, 503]) {
      expect(problemJson(status, "X", "X").status).toBe(status);
    }
  });

  it("type is always about:blank", () => {
    for (const status of [400, 500]) {
      expect(problemJson(status, "X", "X").type).toBe("about:blank");
    }
  });
});

describe("Money type", () => {
  it("is a string representing EGP pounds with 2 decimals", () => {
    const m: Money = "135.00";
    expect(typeof m).toBe("string");
  });

  it("parses decimal strings with exactly 2 decimals", () => {
    expect(parseMoney("135.00")).toBe("135.00");
    expect(parseMoney("-50.00")).toBe("-50.00");
    expect(parseMoney("0.00")).toBe("0.00");
  });

  it("rejects invalid money strings", () => {
    expect(() => parseMoney("135")).toThrow(
      "Money must be a decimal string with exactly 2 decimal places (EGP pounds)",
    );
    expect(() => parseMoney("abc")).toThrow(
      "Money must be a decimal string with exactly 2 decimal places (EGP pounds)",
    );
    expect(() => parseMoney("135.5")).toThrow(
      "Money must be a decimal string with exactly 2 decimal places (EGP pounds)",
    );
    expect(() => parseMoney("135.999")).toThrow(
      "Money must be a decimal string with exactly 2 decimal places (EGP pounds)",
    );
  });

  it("formats back to string", () => {
    expect(formatMoney("135.00")).toBe("135.00");
    expect(formatMoney("-50.00")).toBe("-50.00");
    expect(formatMoney("0.00")).toBe("0.00");
  });

  it("rounds to 2 decimals using half-up", () => {
    expect(roundMoney("135.00")).toBe("135.00");
    expect(roundMoney("135.004")).toBe("135.00");
    expect(roundMoney("135.005")).toBe("135.01");
    expect(roundMoney("135.006")).toBe("135.01");
    expect(roundMoney("-50.5")).toBe("-50.50");
    expect(roundMoney("2.675")).toBe("2.68");
    expect(roundMoney(new Decimal("2.675"))).toBe("2.68");
    expect(roundMoney(new Decimal("0"))).toBe("0.00");
    expect(roundMoney(new Decimal("-0.005"))).toBe("-0.01");
  });

  it("VAT example: 14% on 135.00 = 18.90, total = 153.90", () => {
    const base = new Decimal("135.00");
    const vat = base.mul("0.14").toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const total = base.plus(vat).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    expect(vat.toFixed(2)).toBe("18.90");
    expect(total.toFixed(2)).toBe("153.90");
  });

  it("MoneySchema accepts decimal strings and rejects numbers-as-strings", () => {
    expect(MoneySchema.parse("135.00")).toBe("135.00");
    expect(() => MoneySchema.parse("135")).toThrow();
    expect(() => MoneySchema.parse("abc")).toThrow();
  });
});

describe("CursorPagination", () => {
  it("paginates a full first page and reports has_more", () => {
    const items = Array.from({ length: 11 }, (_, i) => `item-${i}`); // limit 10 + 1
    const result: CursorPaginationOutput<string> = paginateCursor(items, { limit: 10 }, 30);
    expect(result.data).toHaveLength(10);
    expect(result.data[0]).toBe("item-0");
    expect(result.has_more).toBe(true);
    expect(result.next_cursor).not.toBeNull();
  });

  it("returns the final page without an extra row", () => {
    const items = ["item-20", "item-21", "item-22", "item-23", "item-24"]; // 5 rows, no +1
    const result: CursorPaginationOutput<string> = paginateCursor(items, { limit: 10 }, 30);
    expect(result.data).toHaveLength(5);
    expect(result.has_more).toBe(false);
    expect(result.next_cursor).toBeNull();
  });

  it("returns null next_cursor when no more pages", () => {
    const items = ["item-25", "item-26", "item-27", "item-28", "item-29"];
    const nextCursor = btoa("25");
    const result: CursorPaginationOutput<string> = paginateCursor(
      items,
      { cursor: nextCursor, limit: 25 },
      30,
    );
    expect(result.data).toHaveLength(5);
    expect(result.has_more).toBe(false);
    expect(result.next_cursor).toBeNull();
  });

  it("respects custom limit up to max", () => {
    const items = Array.from({ length: 11 }, (_, i) => `item-${i}`);
    const result: CursorPaginationOutput<string> = paginateCursor(items, { limit: 10 }, 30);
    expect(result.data).toHaveLength(10);
    expect(result.has_more).toBe(true);
  });

  it("clips limit to MAX_LIMIT", () => {
    expect(() => CursorPaginationInputSchema.parse({ limit: 101 })).toThrow();
  });

  it("rejects a cursor that is not an opaque encoded offset", () => {
    const items = Array.from({ length: 5 }, (_, i) => `item-${i}`);
    expect(() => paginateCursor(items, { cursor: "not-a-cursor" }, 30)).toThrow();
    expect(() => paginateCursor(items, { cursor: "bnVh" }, 30)).toThrow(); // decodes to non-numeric
    expect(() => paginateCursor(items, { cursor: "!!!" }, 30)).toThrow(); // not valid base64
    expect(() => paginateCursor(items, { cursor: "-1" }, 30)).toThrow(); // negative
  });

  it("rejects a cursor that carries extra data", () => {
    const items = Array.from({ length: 5 }, (_, i) => `item-${i}`);
    expect(() => paginateCursor(items, { cursor: btoa("25&admin") }, 30)).toThrow();
  });

  it("resumes from a cursor (page 2 is not empty)", () => {
    // First page fetched 11 rows (limit 10 + 1); second page must start at item-10.
    const secondPage = Array.from({ length: 11 }, (_, i) => `item-${i + 10}`);
    const first: CursorPaginationOutput<string> = paginateCursor(
      Array.from({ length: 11 }, (_, i) => `item-${i}`),
      { limit: 10 },
      30,
    );
    expect(first.next_cursor).not.toBeNull();
    const second: CursorPaginationOutput<string> = paginateCursor(
      secondPage,
      { cursor: first.next_cursor as string, limit: 10 },
      30,
    );
    expect(second.data).toEqual([
      "item-10",
      "item-11",
      "item-12",
      "item-13",
      "item-14",
      "item-15",
      "item-16",
      "item-17",
      "item-18",
      "item-19",
    ]);
    expect(second.has_more).toBe(true);
  });

  it("handles a short final page on the last cursor", () => {
    const items = ["a", "b", "c"];
    const result: CursorPaginationOutput<string> = paginateCursor(items, {}, 3);
    expect(result.data).toEqual(["a", "b", "c"]);
    expect(result.next_cursor).toBeNull();
    expect(result.has_more).toBe(false);
  });
});

describe("CursorPaginationInputSchema", () => {
  it("accepts valid input", () => {
    const result = CursorPaginationInputSchema.parse({ limit: 20 });
    expect(result.limit).toBe(20);
  });

  it("applies default limit", () => {
    const result = CursorPaginationInputSchema.parse({});
    expect(result.limit).toBe(DEFAULT_LIMIT);
  });

  it("rejects limit > MAX_LIMIT", () => {
    expect(() => CursorPaginationInputSchema.parse({ limit: 101 })).toThrow();
  });

  it("rejects limit < 1", () => {
    expect(() => CursorPaginationInputSchema.parse({ limit: 0 })).toThrow();
  });

  it("rejects non-integer limit", () => {
    expect(() => CursorPaginationInputSchema.parse({ limit: 1.5 })).toThrow();
  });
});

describe("Id schema (UUIDv7)", () => {
  it("accepts valid UUIDv7", () => {
    const id: Id = "0190a1b2-c3d4-7e5f-8a9b-0123456789ab";
    expect(IdSchema.parse(id)).toBe(id);
  });

  it("rejects UUIDv4 (wrong version nibble)", () => {
    const v4: Id = "0190a1b2-c3d4-4e5f-8a9b-0123456789ab";
    expect(() => IdSchema.parse(v4)).toThrow(/version nibble/);
  });

  it("rejects wrong variant bits", () => {
    expect(() => IdSchema.parse("0190a1b2-c3d4-7e5f-0a9b-0123456789ab")).toThrow(/variant bits/);
  });

  it("rejects uppercase / non-canonical form", () => {
    expect(() => IdSchema.parse("0190A1B2-C3D4-7E5F-8A9B-0123456789AB")).toThrow();
  });

  it("rejects invalid UUID", () => {
    expect(() => IdSchema.parse("not-a-uuid")).toThrow();
  });
});

describe("MoneySchema", () => {
  it("parses valid decimal strings", () => {
    expect(MoneySchema.parse("100.00")).toBe("100.00");
    expect(MoneySchema.parse("-50.00")).toBe("-50.00");
  });

  it("rejects fractional strings with wrong precision", () => {
    expect(() => MoneySchema.parse("10.5")).toThrow();
  });

  it("rejects non-numeric strings", () => {
    expect(() => MoneySchema.parse("abc")).toThrow();
  });
});

describe("ContractSchema", () => {
  it("accepts non-empty strings", () => {
    expect(ContractSchema.parse("test-contract")).toBe("test-contract");
  });

  it("rejects empty strings", () => {
    expect(() => ContractSchema.parse("")).toThrow();
  });
});

describe("ProblemDetailsSchema", () => {
  it("accepts valid problem+json", () => {
    const result = ProblemDetailsSchema.parse({
      type: "https://example.com/probs/out-of-credit",
      title: "Out of credit",
      status: 403,
      code: "OUT_OF_CREDIT",
      detail: "Your current balance is 0",
      instance: "/api/v1/account/123",
    });
    expect(result.status).toBe(403);
    expect(result.code).toBe("OUT_OF_CREDIT");
  });

  it("rejects missing required fields", () => {
    expect(() => ProblemDetailsSchema.parse({ title: "X" })).toThrow();
  });

  it("rejects status outside HTTP range", () => {
    expect(() =>
      ProblemDetailsSchema.parse({
        type: "about:blank",
        title: "X",
        status: 600,
        code: "X",
      }),
    ).toThrow();
  });
});
