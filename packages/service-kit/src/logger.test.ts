import { describe, expect, it } from "vitest";
import { REDACTED_FIELDS, redactPaths, parseLogLevel, buildLoggerOptions } from "./logger.js";

describe("logger", () => {
  it("redactPaths includes every redacted field", () => {
    const paths = redactPaths();
    for (const field of REDACTED_FIELDS) {
      expect(paths).toContain(field);
    }
  });

  it("redactPaths includes nested wildcard forms", () => {
    const paths = redactPaths();
    expect(paths).toContain("*.password");
    expect(paths).toContain("req.headers.authorization");
  });

  it("parseLogLevel accepts valid levels", () => {
    expect(parseLogLevel("debug")).toBe("debug");
    expect(parseLogLevel("info")).toBe("info");
  });

  it("parseLogLevel rejects invalid levels", () => {
    expect(() => parseLogLevel("verbose")).toThrow();
    expect(() => parseLogLevel(42)).toThrow();
  });

  it("buildLoggerOptions includes redact config and service name", () => {
    const opts = buildLoggerOptions("info", "identity");
    expect(opts.level).toBe("info");
    expect(opts.redact.censor).toBe("[REDACTED]");
    expect(opts.base.service).toBe("identity");
  });

  it("buildLoggerOptions includes correlationId when provided", () => {
    const opts = buildLoggerOptions("warn", "gateway", "cid-123");
    expect(opts.base.correlationId).toBe("cid-123");
  });

  it("buildLoggerOptions omits correlationId when not provided", () => {
    const opts = buildLoggerOptions("error", "gateway");
    expect("correlationId" in opts.base).toBe(false);
  });
});
