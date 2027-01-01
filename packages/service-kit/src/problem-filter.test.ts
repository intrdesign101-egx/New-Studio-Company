import { describe, expect, it } from "vitest";
import {
  isBusinessError,
  toProblemDetails,
  defaultProblemFilterOptions,
} from "./problem-filter.js";
import { problemJson } from "@neo-studio/contracts";

describe("problem-filter", () => {
  describe("isBusinessError", () => {
    it("returns true for a valid BusinessError object", () => {
      const err = { code: "VALIDATION_FAILED", title: "Validation Failed", status: 400 };
      expect(isBusinessError(err)).toBe(true);
    });

    it("returns true for BusinessError with optional fields", () => {
      const err = {
        code: "NOT_FOUND",
        title: "Not Found",
        status: 404,
        detail: "Resource not found",
        instance: "/api/items/1",
      };
      expect(isBusinessError(err)).toBe(true);
    });

    it("returns false for Error instance", () => {
      expect(isBusinessError(new Error("test"))).toBe(false);
    });

    it("returns false for plain object missing required fields", () => {
      expect(isBusinessError({ code: "X", title: "Y" })).toBe(false);
      expect(isBusinessError({ title: "Y", status: 400 })).toBe(false);
      expect(isBusinessError({ code: "X", status: 400 })).toBe(false);
    });

    it("returns false for null/undefined", () => {
      expect(isBusinessError(null)).toBe(false);
      expect(isBusinessError(undefined)).toBe(false);
    });

    it("returns false for primitive values", () => {
      expect(isBusinessError("error")).toBe(false);
      expect(isBusinessError(400)).toBe(false);
      expect(isBusinessError(true)).toBe(false);
    });

    it("returns false for object with wrong types", () => {
      expect(isBusinessError({ code: 123, title: "Y", status: 400 })).toBe(false);
      expect(isBusinessError({ code: "X", title: 123, status: 400 })).toBe(false);
      expect(isBusinessError({ code: "X", title: "Y", status: "400" })).toBe(false);
    });
  });

  describe("toProblemDetails", () => {
    it("converts BusinessError to ProblemDetails preserving all fields", () => {
      const err = {
        code: "VALIDATION_FAILED",
        title: "Validation Failed",
        status: 400,
        detail: "Field amount must be positive",
        instance: "/api/items",
      };
      const result = toProblemDetails(err);
      expect(result).toEqual(
        problemJson(400, "VALIDATION_FAILED", "Validation Failed", {
          detail: "Field amount must be positive",
          instance: "/api/items",
        }),
      );
    });

    it("converts BusinessError without optional fields", () => {
      const err = { code: "NOT_FOUND", title: "Not Found", status: 404 };
      const result = toProblemDetails(err);
      expect(result).toEqual(problemJson(404, "NOT_FOUND", "Not Found"));
    });

    it("converts generic Error to INTERNAL_ERROR", () => {
      const result = toProblemDetails(new Error("something broke"));
      expect(result).toEqual(problemJson(500, "INTERNAL_ERROR", "Internal Server Error"));
    });

    it("uses custom default status for generic Error", () => {
      const result = toProblemDetails(new Error("not found"), 404);
      expect(result.status).toBe(404);
      expect(result.code).toBe("INTERNAL_ERROR");
    });

    it("converts unknown/primitive to INTERNAL_ERROR", () => {
      expect(toProblemDetails("string error")).toEqual(
        problemJson(500, "INTERNAL_ERROR", "Internal Server Error"),
      );
      expect(toProblemDetails(123)).toEqual(
        problemJson(500, "INTERNAL_ERROR", "Internal Server Error"),
      );
      expect(toProblemDetails(null)).toEqual(
        problemJson(500, "INTERNAL_ERROR", "Internal Server Error"),
      );
      expect(toProblemDetails(undefined)).toEqual(
        problemJson(500, "INTERNAL_ERROR", "Internal Server Error"),
      );
    });

    it("never includes stack, token, or password in output", () => {
      const err = new Error("test");
      Object.assign(err, { stack: "stack trace here" });
      Object.assign(err, { token: "secret-token" });
      Object.assign(err, { password: "secret-pass" });
      const result = toProblemDetails(err);
      const keys = Object.keys(result);
      for (const key of keys) {
        expect(key.toLowerCase()).not.toContain("stack");
        expect(key.toLowerCase()).not.toContain("token");
        expect(key.toLowerCase()).not.toContain("password");
      }
    });
  });

  describe("defaultProblemFilterOptions", () => {
    it("returns includeStack: true for development", () => {
      const opts = defaultProblemFilterOptions("development");
      expect(opts.includeStack).toBe(true);
      expect(opts.environment).toBe("development");
    });

    it("returns includeStack: false for staging", () => {
      const opts = defaultProblemFilterOptions("staging");
      expect(opts.includeStack).toBe(false);
      expect(opts.environment).toBe("staging");
    });

    it("returns includeStack: false for production", () => {
      const opts = defaultProblemFilterOptions("production");
      expect(opts.includeStack).toBe(false);
      expect(opts.environment).toBe("production");
    });
  });
});
