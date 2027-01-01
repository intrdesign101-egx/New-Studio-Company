import { describe, expect, it } from "vitest";
import { Decimal } from "decimal.js";

import {
  problemJson,
  parseMoney,
  formatMoney,
  roundMoney,
  majorToMinor,
  minorToMajor,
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
  it("is a bigint representing minor units", () => {
    const m: Money = BigInt("1500"); // $15.00 in minor units
    expect(typeof m).toBe("bigint");
  });

  it("parses integer strings", () => {
    expect(parseMoney("100")).toBe(BigInt(100));
    expect(parseMoney("-50")).toBe(BigInt(-50));
    expect(parseMoney("0")).toBe(BigInt(0));
  });

  it("rejects non-integer strings", () => {
    expect(() => parseMoney("1.5")).toThrow("Money must be an integer string of minor units");
    expect(() => parseMoney("abc")).toThrow("Money must be an integer string of minor units");
    expect(() => parseMoney("10.5")).toThrow("Money must be an integer string of minor units");
    expect(() => parseMoney("0.99")).toThrow("Money must be an integer string of minor units");
  });

  it("formats back to string", () => {
    expect(formatMoney(BigInt("100"))).toBe("100");
    expect(formatMoney(BigInt("-50"))).toBe("-50");
    expect(formatMoney(BigInt("0"))).toBe("0");
  });

  it("rounds to nearest minor unit using half-up rounding (away from zero on halves)", () => {
    // roundMoney converts major units -> minor units (scale 100)
    expect(roundMoney(100.4)).toBe(BigInt(10040));
    expect(roundMoney(100.5)).toBe(BigInt(10050));
    expect(roundMoney(100.555)).toBe(BigInt(10056)); // half-up on 3rd decimal
    expect(roundMoney(100.6)).toBe(BigInt(10060));
    expect(roundMoney(101.5)).toBe(BigInt(10150));
    expect(roundMoney(-50.5)).toBe(BigInt(-5050));
    expect(roundMoney("2.675")).toBe(BigInt(268)); // exact decimal, no float drift
    expect(roundMoney(new Decimal("2.675"))).toBe(BigInt(268));
    expect(roundMoney(new Decimal("0"))).toBe(BigInt(0));
    expect(roundMoney(new Decimal("-0.005"))).toBe(BigInt(-1)); // away from zero
  });

  it("converts major <-> minor exactly", () => {
    expect(majorToMinor("12.3456")).toBe("1235"); // half-up
    expect(majorToMinor(new Decimal("12.3456"))).toBe("1235");
    expect(majorToMinor(12.34)).toBe("1234");
    expect(minorToMajor(BigInt(1234))).toBe("12.3400");
    expect(minorToMajor("0")).toBe("0.0000");
    expect(minorToMajor("-100")).toBe("-1.0000");
    expect(minorToMajor("999999999")).toBe("9999999.9900");
  });

  it("supports large minor unit values", () => {
    const large = BigInt("999999999"); // ~$10 million in minor units
    expect(formatMoney(large)).toBe("999999999");
  });
});

describe("CursorPagination", () => {
  it("paginates items from the start with default limit", () => {
    const items = ["a", "b", "c"];
    const result: CursorPaginationOutput<string> = paginateCursor(items, {}, 3);
    expect(result.data).toEqual(["a", "b", "c"]);
    expect(result.next_cursor).toBeNull();
    expect(result.has_more).toBe(false);
  });

  it("returns a cursor when there are more pages", () => {
    const items = Array.from({ length: 25 }, (_, i) => `item-${i}`);
    const result: CursorPaginationOutput<string> = paginateCursor(items, {}, 50);
    expect(result.data).toHaveLength(20);
    expect(result.has_more).toBe(true);
    expect(result.next_cursor).not.toBeNull();
  });

  it("returns null next_cursor when no more pages", () => {
    const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);
    // cursor decodes to offset 25, leaving 5 items returned on the next page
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
    const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);
    const result: CursorPaginationOutput<string> = paginateCursor(items, { limit: 10 }, 30);
    expect(result.data).toHaveLength(10);
    expect(result.has_more).toBe(true);
  });

  it("clips limit to MAX_LIMIT", () => {
    expect(() => CursorPaginationInputSchema.parse({ limit: 101 })).toThrow();
  });

  it("rejects a cursor that is not an opaque encoded offset", () => {
    const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);
    expect(() => paginateCursor(items, { cursor: "not-a-cursor" }, 30)).toThrow();
    expect(() => paginateCursor(items, { cursor: "bnVh" }, 30)).toThrow(); // decodes to non-numeric
    expect(() => paginateCursor(items, { cursor: "!!!" }, 30)).toThrow(); // not valid base64
    expect(() => paginateCursor(items, { cursor: "-1" }, 30)).toThrow(); // negative
  });

  it("rejects a cursor that carries extra data", () => {
    const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);
    expect(() => paginateCursor(items, { cursor: btoa("25&admin") }, 30)).toThrow();
  });

  it("resumes from a cursor", () => {
    const items = Array.from({ length: 30 }, (_, i) => `item-${i}`);
    const first: CursorPaginationOutput<string> = paginateCursor(items, { limit: 10 }, 30);
    expect(first.next_cursor).not.toBeNull();
    const second: CursorPaginationOutput<string> = paginateCursor(
      items,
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
  it("parses valid integer strings", () => {
    expect(MoneySchema.parse("100")).toBe(BigInt(100));
    expect(MoneySchema.parse("-50")).toBe(BigInt(-50));
  });

  it("rejects fractional strings", () => {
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
