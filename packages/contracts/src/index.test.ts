import { describe, expect, it } from "vitest";

import {
  problemJson,
  parseMoney,
  formatMoney,
  roundMoney,
  type Contract,
  type ProblemDetails,
  type Money,
  PaginationInputSchema,
  paginate,
  type PaginationOutput,
  IdSchema,
  type Id,
  MoneySchema,
  ContractSchema,
  ProblemDetailsSchema,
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

  it("rounds to nearest minor unit using banker's rounding (half to even)", () => {
    // .5 rounds to nearest even
    expect(roundMoney(100.4)).toBe(BigInt(100));
    expect(roundMoney(100.5)).toBe(BigInt(100)); // floor=100 even -> 100
    expect(roundMoney(101.5)).toBe(BigInt(102)); // floor=101 odd -> 102
    expect(roundMoney(100.6)).toBe(BigInt(101));
    expect(roundMoney(-50.5)).toBe(BigInt(-50)); // floor=50 even -> -50
    expect(roundMoney(-51.5)).toBe(BigInt(-52)); // floor=51 odd -> -52
  });

  it("supports large minor unit values", () => {
    const large = BigInt("999999999"); // ~$10 million in minor units
    expect(formatMoney(large)).toBe("999999999");
  });
});

describe("Pagination", () => {
  it("paginates items with defaults", () => {
    const items = ["a", "b", "c"];
    const result: PaginationOutput<string> = paginate(items, 3, {});
    expect(result.items).toEqual(["a", "b", "c"]);
    expect(result.total).toBe(3);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
    expect(result.totalPages).toBe(1);
  });

  it("paginates across multiple pages", () => {
    const items = Array.from({ length: 25 }, (_, i) => `item-${i}`);
    const result: PaginationOutput<string> = paginate(items, 50, { page: 2, pageSize: 25 });
    expect(result.total).toBe(50);
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(25);
    expect(result.totalPages).toBe(2);
    expect(result.items).toHaveLength(25);
  });

  it("computes totalPages with remainder", () => {
    const items = ["a", "b", "c"];
    const result: PaginationOutput<string> = paginate(items, 10, { page: 1, pageSize: 3 });
    expect(result.totalPages).toBe(4); // ceil(10/3) = 4
  });
});

describe("PaginationInputSchema", () => {
  it("accepts valid input", () => {
    const result = PaginationInputSchema.parse({ page: 1, pageSize: 20 });
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it("applies defaults", () => {
    const result = PaginationInputSchema.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it("rejects page < 1", () => {
    expect(() => PaginationInputSchema.parse({ page: 0 })).toThrow();
  });

  it("rejects pageSize > 100", () => {
    expect(() => PaginationInputSchema.parse({ pageSize: 101 })).toThrow();
  });

  it("rejects non-integer page", () => {
    expect(() => PaginationInputSchema.parse({ page: 1.5 })).toThrow();
  });
});

describe("Id schema (UUIDv7)", () => {
  it("accepts valid UUIDv7", () => {
    const id: Id = "0190a1b2-c3d4-7e5f-8a9b-0123456789ab";
    expect(IdSchema.parse(id)).toBe(id);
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
