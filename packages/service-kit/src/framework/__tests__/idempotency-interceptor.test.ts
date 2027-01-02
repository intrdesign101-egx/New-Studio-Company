import "reflect-metadata";
import { describe, expect, it, beforeEach } from "vitest";
import type { CallHandler, ExecutionContext } from "@nestjs/common";
import { of, throwError } from "rxjs";

import { IdempotencyInterceptor } from "../idempotency-interceptor.js";
import {
  InMemoryIdempotencyStore,
  hashPayload,
  type IdempotencyRecord,
} from "../../idempotency.js";
import { scopeIdempotencyKey } from "../idempotency-interceptor.js";

const VALID_KEY = "abcdefghijklmnopqrstuvwxyz0123456789ABCDEF";

interface TestUser {
  tenantId?: string;
  id?: string;
  sub?: string;
}

function makeExecutionContext(
  method: string,
  headers: Record<string, string> = {},
  body?: unknown,
  user?: TestUser,
  routePath = "/orders",
): ExecutionContext {
  const request: Record<string, unknown> = { method, headers, body };
  if (user !== undefined) request.user = user;
  request.route = { path: routePath };
  return {
    getClass: () => class MockController {},
    getHandler: () => async () => undefined,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

const USER_A: TestUser = { tenantId: "t1", id: "user-a" };

/** Pre-populate the store with a record keyed by the same scope the interceptor uses. */
async function seedCompleted(
  store: InMemoryIdempotencyStore,
  user: TestUser,
  key: string,
  payloadHash: string,
  response: unknown,
  statusCode = 201,
): Promise<IdempotencyRecord> {
  const scoped = scopeIdempotencyKey(user, "POST", "/orders", key);
  await store.store(scoped, payloadHash, response, statusCode);
  const scopedRecord = await store.check(scoped, payloadHash);
  if (scopedRecord.status !== "replay" || scopedRecord.record === undefined) {
    throw new Error("expected a completed record");
  }
  return scopedRecord.record;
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

      // Pre-populate store with an in-progress record under the same scope.
      const scoped = scopeIdempotencyKey(USER_A, "POST", "/orders", VALID_KEY);
      await store.reserve(scoped, payloadHash);

      const ctx = makeExecutionContext(
        "POST",
        { "idempotency-key": VALID_KEY },
        { test: "data" },
        USER_A,
      );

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

      await seedCompleted(store, USER_A, VALID_KEY, hashPayload({ test: "data" }), storedResponse);

      const ctx = makeExecutionContext(
        "POST",
        { "idempotency-key": VALID_KEY },
        { test: "data" },
        USER_A,
      );

      const result = await interceptor.intercept(ctx, makeHandler({ ok: true })).toPromise();
      expect(result).toEqual(storedResponse);
    });
  });

  describe("conflict (different payload, same key)", () => {
    it("returns 409 IDEMPOTENCY_CONFLICT when payload differs", async () => {
      await seedCompleted(store, USER_A, VALID_KEY, hashPayload({ test: "data1" }), { id: 1 }, 200);

      const ctx = makeExecutionContext(
        "POST",
        { "idempotency-key": VALID_KEY },
        { test: "data2" },
        USER_A,
      );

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

  describe("identity scoping", () => {
    it("does not share a response between two users with the same key", async () => {
      const store = new InMemoryIdempotencyStore();
      const interceptor = new IdempotencyInterceptor({ store });

      const first = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "t1",
              id: "user-a",
            },
          ),
          makeHandler({ owner: "a" }),
        )
        .toPromise();
      expect(first).toEqual({ owner: "a" });

      const second = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "t1",
              id: "user-b",
            },
          ),
          makeHandler({ owner: "b" }),
        )
        .toPromise();
      expect(second).toEqual({ owner: "b" });
      // Both records exist independently.
      expect(store.size()).toBe(2);
    });

    it("does not share a response between tenants", async () => {
      const store = new InMemoryIdempotencyStore();
      const interceptor = new IdempotencyInterceptor({ store });

      await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "tenant-a",
              id: "user-1",
            },
          ),
          makeHandler({ tenant: "a" }),
        )
        .toPromise();

      const result = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "tenant-b",
              id: "user-1",
            },
          ),
          makeHandler({ tenant: "b" }),
        )
        .toPromise();
      expect(result).toEqual({ tenant: "b" });
    });

    it("does not reuse a key across routes", async () => {
      const store = new InMemoryIdempotencyStore();
      const interceptor = new IdempotencyInterceptor({ store });

      await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "t1",
              id: "user-a",
            },
          ),
          makeHandler({ route: "one" }),
        )
        .toPromise();

      const second = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            { tenantId: "t1", id: "user-a" },
            "/other",
          ),
          makeHandler({ route: "two" }),
        )
        .toPromise();
      expect(second).toEqual({ route: "two" });
      expect(store.size()).toBe(2);
    });

    it("scopes records to one user within the same tenant and route", async () => {
      const store = new InMemoryIdempotencyStore();
      const interceptor = new IdempotencyInterceptor({ store });

      const userA = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 1 },
            {
              tenantId: "t1",
              id: "user-a",
            },
          ),
          makeHandler({ owner: "a" }),
        )
        .toPromise();
      expect(userA).toEqual({ owner: "a" });

      // Same user, same route, different payload with same key -> conflict.
      const conflict = await interceptor
        .intercept(
          makeExecutionContext(
            "POST",
            { "idempotency-key": VALID_KEY },
            { n: 2 },
            {
              tenantId: "t1",
              id: "user-a",
            },
          ),
          makeHandler({ owner: "a2" }),
        )
        .toPromise()
        .catch((e: unknown) => (e as { response: { code: string } }).response.code);
      expect(conflict).toBe("IDEMPOTENCY_CONFLICT");
    });
  });

  describe("store on success, release on error", () => {
    it("stores response on successful handler execution", async () => {
      const payloadHash = hashPayload({ test: "data" });

      const ctx = makeExecutionContext(
        "POST",
        { "idempotency-key": VALID_KEY },
        { test: "data" },
        USER_A,
      );
      const result = await interceptor
        .intercept(ctx, makeHandler({ id: 42, status: "created" }))
        .toPromise();
      expect(result).toEqual({ id: 42, status: "created" });

      // Verify stored in store (scoped key).
      const check = await store.check(
        scopeIdempotencyKey(USER_A, "POST", "/orders", VALID_KEY),
        payloadHash,
      );
      expect(check.status).toBe("replay");
      if (check.record === undefined) {
        throw new Error("expected an idempotency record after successful run");
      }
      expect(check.record.response).toEqual({ id: 42, status: "created" });
    });

    it("releases key when handler throws an error", async () => {
      const payloadHash = hashPayload({ test: "data" });

      const ctx = makeExecutionContext(
        "POST",
        { "idempotency-key": VALID_KEY },
        { test: "data" },
        USER_A,
      );

      await expect(
        interceptor.intercept(ctx, makeErrorHandler(new Error("Handler failed"))).toPromise(),
      ).rejects.toThrow("Handler failed");

      // Key should be released (no record exists) for the scoped key.
      const check = await store.check(
        scopeIdempotencyKey(USER_A, "POST", "/orders", VALID_KEY),
        payloadHash,
      );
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
        USER_A,
      );
      // The custom header interceptor uses the same store and scope derivation.

      const result = await customInterceptor.intercept(ctx, makeHandler({ ok: true })).toPromise();
      expect(result).toEqual({ ok: true });
    });
  });
});
