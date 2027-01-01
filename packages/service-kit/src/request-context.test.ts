import { describe, expect, it } from "vitest";
import { IdSchema } from "@neo-studio/contracts";
import {
  generateCorrelationId,
  extractCorrelationId,
  ensureCorrelationId,
} from "./request-context.js";

describe("request-context", () => {
  describe("generateCorrelationId", () => {
    it("returns a string in UUID format", () => {
      const id = generateCorrelationId();
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("generates different IDs on consecutive calls", () => {
      const id1 = generateCorrelationId();
      const id2 = generateCorrelationId();
      expect(id1).not.toBe(id2);
    });

    it("returns a valid UUIDv7 accepted by IdSchema", () => {
      const id = generateCorrelationId();
      expect(IdSchema.parse(id)).toBe(id);
    });
  });

  describe("extractCorrelationId", () => {
    it("extracts x-request-id when present", () => {
      const headers = { "x-request-id": "abc123", "content-type": "application/json" };
      expect(extractCorrelationId(headers)).toBe("abc123");
    });

    it("extracts x-correlation-id when present", () => {
      const headers = { "x-correlation-id": "xyz789" };
      expect(extractCorrelationId(headers)).toBe("xyz789");
    });

    it("extracts correlation-id when present", () => {
      const headers = { "correlation-id": "corr-456" };
      expect(extractCorrelationId(headers)).toBe("corr-456");
    });

    it("prefers x-request-id over x-correlation-id", () => {
      const headers = { "x-request-id": "first", "x-correlation-id": "second" };
      expect(extractCorrelationId(headers)).toBe("first");
    });

    it("returns undefined when no correlation header present", () => {
      const headers = { "content-type": "application/json" };
      expect(extractCorrelationId(headers)).toBeUndefined();
    });

    it("returns undefined for empty headers", () => {
      expect(extractCorrelationId({})).toBeUndefined();
    });
  });

  describe("ensureCorrelationId", () => {
    it("returns existing correlation ID and adds x-request-id header", () => {
      const headers = { "x-request-id": "existing-id" };
      const { correlationId, headers: newHeaders } = ensureCorrelationId(headers);
      expect(correlationId).toBe("existing-id");
      expect(newHeaders["x-request-id"]).toBe("existing-id");
    });

    it("generates new ID when none present and adds header", () => {
      const headers = { "content-type": "application/json" };
      const { correlationId, headers: newHeaders } = ensureCorrelationId(headers);
      expect(correlationId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(newHeaders["x-request-id"]).toBe(correlationId);
    });

    it("does not mutate original headers", () => {
      const headers = { "content-type": "application/json" };
      const { headers: newHeaders } = ensureCorrelationId(headers);
      expect("x-request-id" in headers).toBe(false);
      expect(newHeaders["x-request-id"]).toBeDefined();
    });

    it("generates unique IDs on multiple calls without headers", () => {
      const { correlationId: id1, headers: h1 } = ensureCorrelationId({});
      const { correlationId: id2, headers: h2 } = ensureCorrelationId({});
      expect(id1).not.toBe(id2);
      expect(h1["x-request-id"]).toBe(id1);
      expect(h2["x-request-id"]).toBe(id2);
    });
  });
});
