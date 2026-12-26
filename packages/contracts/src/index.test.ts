import { describe, expect, it } from "vitest";

import {
  problemJson,
  parseMoney,
  formatMoney,
  type Contract,
  type ProblemDetails,
  type Money,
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

  it("omits detail when none is supplied", () => {
    const body = problemJson(500, "INTERNAL_ERROR", "Internal Server Error");
    expect("detail" in body).toBe(false);
  });

  it("includes detail when supplied", () => {
    const body = problemJson(400, "VALIDATION_FAILED", "Validation Failed", {
      detail: "Field amount must be positive",
    });
    expect(body.detail).toBe("Field amount must be positive");
  });

  it("includes instance when supplied and leaves it out otherwise", () => {
    const withInstance = problemJson(404, "NOT_FOUND", "Not Found", {
      instance: "/api/v1/projects/0190",
    });
    expect(withInstance.instance).toBe("/api/v1/projects/0190");

    const withoutInstance = problemJson(404, "NOT_FOUND", "Not Found");
    expect("instance" in withoutInstance).toBe(false);
  });

  it("never includes internal-only keys regardless of inputs", () => {
    const body = problemJson(403, "FORBIDDEN", "Forbidden", {
      detail: "You are not the owner of this unit",
      instance: "/api/v1/units/0190",
    });
    const keys = Object.keys(body);
    expect(keys).toContain("type");
    expect(keys).toContain("title");
    expect(keys).toContain("status");
    expect(keys).toContain("code");
    expect(keys).toContain("detail");
    expect(keys).toContain("instance");
    // No stack traces, tokens, or internal headers may leak through the shape.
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
});

describe("Money type", () => {
  it("is a bigint representing minor units", () => {
    const m: Money = BigInt("1500"); // $15.00 in minor units
    expect(typeof m).toBe("bigint");
  });

  it("parses integer strings", () => {
    expect(parseMoney("100")).toBe(BigInt(100));
    expect(parseMoney("-50")).toBe(BigInt(-50));
  });

  it("rejects non-integer strings", () => {
    expect(() => parseMoney("1.5")).toThrow();
    expect(() => parseMoney("abc")).toThrow();
  });

  it("formats back to string", () => {
    expect(formatMoney(BigInt("100"))).toBe("100");
  });
});
