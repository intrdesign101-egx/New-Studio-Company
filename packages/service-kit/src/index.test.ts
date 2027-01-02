import { describe, expect, it } from "vitest";

import { problemJson, type ProblemDetails } from "@neo-studio/contracts";
import { ServiceConfigSchema, loadServiceConfig } from "./config.js";

describe("problemJson (RFC 9457) from service-kit", () => {
  it("builds a minimal problem+json with type, title, status and code", () => {
    const body: ProblemDetails = problemJson(400, "VALIDATION_FAILED", "Validation Failed");

    expect(body).toEqual({
      type: "https://api.neo-studio.com/errors/invalid-input",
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

  it("uses the catalogue type, or about:blank outside it", () => {
    expect(problemJson(403, "CODE", "Title").type).toBe(
      "https://api.neo-studio.com/errors/forbidden",
    );
    expect(problemJson(502, "CODE", "Title").type).toBe("about:blank");
  });
});

describe("ServiceConfig validation", () => {
  it("accepts valid config with all fields", () => {
    const config = loadServiceConfig({
      apiUrl: "https://api.example.com",
      environment: "production",
      port: 443,
      logLevel: "warn",
    });
    expect(config.apiUrl).toBe("https://api.example.com");
    expect(config.environment).toBe("production");
    expect(config.port).toBe(443);
    expect(config.logLevel).toBe("warn");
  });

  it("applies defaults for optional fields", () => {
    const config = loadServiceConfig({
      apiUrl: "http://localhost:3000",
      environment: "development",
    });
    expect(config.port).toBe(3000);
    expect(config.logLevel).toBe("info");
  });

  it("rejects non-URL apiUrl", () => {
    expect(() => loadServiceConfig({ apiUrl: "not-a-url", environment: "development" })).toThrow(
      /apiUrl/,
    );
  });

  it("rejects invalid environment", () => {
    expect(() =>
      loadServiceConfig({ apiUrl: "http://localhost:3000", environment: "prod" }),
    ).toThrow(/environment/);
  });

  it("rejects port out of range", () => {
    expect(() =>
      loadServiceConfig({ apiUrl: "http://localhost:3000", environment: "development", port: 0 }),
    ).toThrow(/port/);

    expect(() =>
      loadServiceConfig({
        apiUrl: "http://localhost:3000",
        environment: "development",
        port: 99999,
      }),
    ).toThrow(/port/);
  });

  it("rejects missing apiUrl", () => {
    expect(() => loadServiceConfig({ environment: "development" })).toThrow(/apiUrl/);
  });

  it("rejects missing environment", () => {
    expect(() => loadServiceConfig({ apiUrl: "http://localhost:3000" })).toThrow(/environment/);
  });

  it("ServiceConfigSchema is the zod schema behind loadServiceConfig", () => {
    expect(() =>
      ServiceConfigSchema.parse({ apiUrl: "http://localhost", environment: "development" }),
    ).not.toThrow();
  });
});
