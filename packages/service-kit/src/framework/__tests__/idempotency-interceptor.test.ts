import "reflect-metadata";
import { describe, expect, it, beforeEach } from "vitest";
import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { of, throwError } from "rxjs";

import { IdempotencyInterceptor } from "../idempotency-interceptor.js";
import { InMemoryIdempotencyStore, hashPayload } from "../../idempotency.js";

const VALID_KEY = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

function makeExecutionContext(
  method: string,
  headers: Record<string, string> = {},
  body?: unknown,
): ExecutionContext {
  const request = { method, headers, body };
  return {
    getClass: () => class MockController {},
    getHandler: () => async () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function makeHandler(response: unknown = { ok: true }): CallHandler {
  return { handle: () => of(response) };
}

function makeErrorHandler(error: Error): CallHandler {
  return { handle: () => throwError(() => error) };
}

describe("IdempotencyInterceptor", () => {
  let store: InMemoryIdempotencyStore;
  let interceptor: IdempotencyInterceptor;

  beforeEach(() => {
    store = new InMemoryIdempotencyStore();
    interceptor = new IdempotencyInterceptor({ store });
  });

  describe("extractKey", () => {
    it("returns undefined when no idempotency header present", () => {
      expect(interceptor.extractKeyForTest({})).toBeUndefined();
    });

    it("returns value from idempotency-key header", () => {
      expect(interceptor.extractKeyForTest({ "idempotency-key": "test-key-123" })).toBe(
        "test-key-123",
      );
    });

    it("returns value from x-idempotency-key header", () => {
      expect(interceptor.extractKeyForTest({ "x-idempotency-key": "test-key-456" })).toBe(
        "test-key-456",
      );
    });

    it("prefers first matching header in configured order", () => {
      expect(
        interceptor.extractKeyForTest({
          "x-idempotency-key": "second",
          "idempotency-key": "first",
        }),
      ).toBe("first");
    });

    it("returns undefined for empty string header value", () => {
      expect(interceptor.extractKeyForTest({ "idempotency-key": "" })).toBeUndefined();
    });
  });

  describe("skipSafeMethods", () => {
    it("passes through GET requests without idempotency check", async () => {
      const result = await interceptor
        .intercept(makeExecutionContext("GET", {}, { ignored: true }), makeHandler({ ok: true }))
        .toPromise();
      expect(result).toEqual({ ok: true });
    });

    it("passes through HEAD requests without idempotency check", async () => {
      const result = await interceptor
        .intercept(
          makeExecutionContext("HEAD", { "idempotency-key": VALID_KEY }, {}),
          makeHandler({ ok: true }),
        )
        .toPromise();
      expect(result).toEqual({ ok: true });
    });

    it("passes through OPTIONS requests without idempotency check", async () => {
      const result = await interceptor
        .intercept(
          makeExecutionContext("OPTIONS", { "idempotency-key": VALID_KEY }, {}),
          makeHandler({ ok: true }),
        )
        .toPromise();
      expect(result).toEqual({ ok: true });
    });

    it("checks idempotency for POST requests", async () => {
      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data" });
      const result = await interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise();
      expect(result).toEqual({ ok: true });
    });
  });

  describe("invalid key", () => {
    it("throws 400 INVALID_IDEMPOTENCY_KEY for malformed key", async () => {
      const ctx = makeExecutionContext("POST", { "idempotency-key": "not-a-uuid" }, {});
      await expect(
        interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise(),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          status: 400,
          code: "INVALID_IDEMPOTENCY_KEY",
        }),
      });
    });
  });

  describe("in-progress duplicate (409)", () => {
    it("returns 409 IDEMPOTENCY_IN_PROGRESS when key is in-progress", async () => {
      const payloadHash = hashPayload({ test: "data" });

      // Pre-populate store with an in-progress record.
      await store.reserve(VALID_KEY, payloadHash);

      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data" });

      await expect(
        interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise(),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          status: 409,
          code: "IDEMPOTENCY_IN_PROGRESS",
        }),
      });
    });
  });

  describe("replay (returns stored response)", () => {
    it("returns stored response for completed request with matching payload", async () => {
      const storedResponse = { id: 123, created: true };

      await store.store(VALID_KEY, hashPayload({ test: "data" }), storedResponse, 201);

      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data" });

      const result = await interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise();
      expect(result).toEqual(storedResponse);
    });
  });

  describe("conflict (different payload, same key)", () => {
    it("returns 409 IDEMPOTENCY_CONFLICT when payload differs", async () => {
      await store.store(VALID_KEY, hashPayload({ test: "data1" }), { id: 1 }, 200);

      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data2" });

      await expect(
        interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise(),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          status: 409,
          code: "IDEMPOTENCY_CONFLICT",
        }),
      });
    });
  });

  describe("store on success, release on error", () => {
    it("stores response on successful handler execution", async () => {
      const payloadHash = hashPayload({ test: "data" });

      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data" });
      const result = await interceptor
        .intercept(ctx, makeHandler({ id: 42, status: "created" }))
        .toPromise();
      expect(result).toEqual({ id: 42, status: "created" });

      // Verify stored in store.
      const check = await store.check(VALID_KEY, payloadHash);
      expect(check.status).toBe("replay");
      if (check.record === undefined) {
        throw new Error("expected an idempotency record after successful run");
      }
      expect(check.record.response).toEqual({ id: 42, status: "created" });
    });

    it("releases key when handler throws an error", async () => {
      const payloadHash = hashPayload({ test: "data" });

      const ctx = makeExecutionContext("POST", { "idempotency-key": VALID_KEY }, { test: "data" });

      await expect(
        interceptor.intercept(ctx, makeErrorHandler(new Error("Handler failed"))).toPromise(),
      ).rejects.toThrow("Handler failed");

      // Key should be released (no record exists).
      const check = await store.check(VALID_KEY, payloadHash);
      expect(check.status).toBe("new");
    });
  });

  describe("custom header names", () => {
    it("uses custom header names when configured", async () => {
      const customInterceptor = new IdempotencyInterceptor({
        store,
        headerNames: ["custom-idempotency-key"],
      });

      const ctx = makeExecutionContext(
        "POST",
        { "custom-idempotency-key": VALID_KEY },
        { test: "data" },
      );

      const result = await customInterceptor.intercept(ctx, makeHandler({ ok: true })).toPromise();
      expect(result).toEqual({ ok: true });
    });
  });
});
