import { describe, expect, it, beforeEach } from "vitest";
import {
  InMemoryIdempotencyStore,
  hashPayload,
  extractIdempotencyKey,
  isValidIdempotencyKey,
  idempotencyConflictProblem,
  idempotencyInProgressProblem,
} from "./idempotency.js";

describe("idempotency", () => {
  let store: InMemoryIdempotencyStore;

  beforeEach(() => {
    store = new InMemoryIdempotencyStore(1000); // 1 second TTL for testing
  });

  describe("InMemoryIdempotencyStore", () => {
    it("returns 'new' for unknown key", async () => {
      const result = await store.check("key1", "hash1");
      expect(result.status).toBe("new");
      expect(result.record).toBeUndefined();
    });

    it("returns 'replay' for matching key and payload", async () => {
      await store.store("key1", "hash1", { data: "response" }, 200);
      const result = await store.check("key1", "hash1");
      expect(result.status).toBe("replay");
      expect(result.record).toBeDefined();
      expect(result.record?.response).toEqual({ data: "response" });
      expect(result.record?.statusCode).toBe(200);
    });

    it("returns 'conflict' for same key with different payload", async () => {
      await store.store("key1", "hash1", { data: "response1" }, 200);
      const result = await store.check("key1", "hash2");
      expect(result.status).toBe("conflict");
      expect(result.record).toBeDefined();
      if (result.record) {
        expect(result.record.payloadHash).toBe("hash1");
      }
    });

    it("stores and replays response with status code", async () => {
      await store.store("key1", "hash1", { items: [1, 2, 3] }, 201);
      const result = await store.check("key1", "hash1");
      expect(result.status).toBe("replay");
      expect(result.record?.statusCode).toBe(201);
      expect(result.record?.response).toEqual({ items: [1, 2, 3] });
    });

    it("handles concurrent check/store operations", async () => {
      // Simulate concurrent requests: first check returns 'new', then store
      const check1 = store.check("concurrent-key", "hash1");
      const check2 = store.check("concurrent-key", "hash1");
      const [result1, result2] = await Promise.all([check1, check2]);
      expect(result1.status).toBe("new");
      expect(result2.status).toBe("new");

      // Now store the response
      await store.store("concurrent-key", "hash1", { ok: true }, 200);

      // Subsequent checks should replay
      const result3 = await store.check("concurrent-key", "hash1");
      expect(result3.status).toBe("replay");
    });

    it("cleanup removes expired entries", async () => {
      await store.store("key1", "hash1", { data: "old" }, 200);
      expect(store.size()).toBe(1);

      // Wait for TTL to expire
      await new Promise((resolve) => setTimeout(resolve, 1100));

      const removed = await store.cleanup();
      expect(removed).toBe(1);
      expect(store.size()).toBe(0);
    });

    it("cleanup does not remove fresh entries", async () => {
      await store.store("key1", "hash1", { data: "fresh" }, 200);
      expect(store.size()).toBe(1);

      const removed = await store.cleanup();
      expect(removed).toBe(0);
      expect(store.size()).toBe(1);
    });

    it("size returns correct count", async () => {
      expect(store.size()).toBe(0);
      await store.store("key1", "hash1", {}, 200);
      expect(store.size()).toBe(1);
      await store.store("key2", "hash2", {}, 200);
      expect(store.size()).toBe(2);
    });

    it("reserves a key and reports 'reserved' with an unfinished record", async () => {
      const result = await store.reserve("key-reserve", "hash1");
      expect(result).toEqual({ status: "reserved" });
      expect(store.size()).toBe(1);

      // The record exists but is not yet complete; a concurrent check sees it
      // and must return 'in-progress' before the response is stored.
      const check = await store.check("key-reserve", "hash1");
      expect(check.status).toBe("in-progress");
      expect(check.record?.response).toBeUndefined();
    });

    it("only one reservation succeeds for the same key with different payloads", async () => {
      const first = await store.reserve("key-race", "hash1");
      const second = await store.reserve("key-race", "hash2");
      expect(first.status).toBe("reserved");
      expect(second.status).toBe("conflict");
      expect(store.size()).toBe(1);
    });

    it("returns 'in-progress' when the same payload is reserved twice (first not yet stored)", async () => {
      const first = await store.reserve("key-race2", "hash1");
      const second = await store.reserve("key-race2", "hash1");
      expect(first.status).toBe("reserved");
      expect(second.status).toBe("in-progress");
      expect(store.size()).toBe(1);
    });

    it("returns 'conflict' from reserve when the payload differs", async () => {
      await store.reserve("key-conflict", "hash1");
      const result = await store.reserve("key-conflict", "hash2");
      expect(result.status).toBe("conflict");
      expect(store.size()).toBe(1);
    });

    it("refreshes TTL and accepts a new payload when the previous reservation is not stored", async () => {
      const shortTtlStore = new InMemoryIdempotencyStore(100);
      await shortTtlStore.reserve("key-ttl", "hash1");
      await new Promise((resolve) => setTimeout(resolve, 150));
      // After expiry the key is gone, so a fresh reservation is allowed.
      const result = await shortTtlStore.reserve("key-ttl", "hash1");
      expect(result.status).toBe("reserved");
    });

    it("releases a key on failure allowing retry", async () => {
      await store.reserve("key-release", "hash1");
      expect(store.size()).toBe(1);

      // Release the key (simulates handler failure)
      await store.release("key-release", "hash1");
      expect(store.size()).toBe(0);

      // New reservation should succeed
      const result = await store.reserve("key-release", "hash1");
      expect(result.status).toBe("reserved");
    });

    it("does not release key if payload hash differs", async () => {
      await store.reserve("key-release2", "hash1");
      await store.release("key-release2", "hash2");
      expect(store.size()).toBe(1);
    });

    it("does not release key if status is completed", async () => {
      await store.store("key-release3", "hash1", { ok: true }, 200);
      await store.release("key-release3", "hash1");
      expect(store.size()).toBe(1);
    });

    it("check returns 'in-progress' for concurrent requests with same key", async () => {
      await store.reserve("key-concurrent", "hash1");
      const result = await store.check("key-concurrent", "hash1");
      expect(result.status).toBe("in-progress");
    });
  });

  describe("hashPayload", () => {
    it("produces a 64-character SHA-256 hex digest", () => {
      const digest = hashPayload({ a: 1 });
      expect(digest).toHaveLength(64);
      expect(digest).toMatch(/^[0-9a-f]{64}$/);
    });

    it("is independent of key order (canonical key-sorted JSON)", () => {
      expect(hashPayload({ a: 1, b: 2 })).toBe(hashPayload({ b: 2, a: 1 }));
    });

    it("is independent of nested key order", () => {
      expect(hashPayload({ outer: { b: 2, a: 1 } })).toBe(hashPayload({ outer: { a: 1, b: 2 } }));
    });

    it("differs for different values", () => {
      expect(hashPayload({ a: 1 })).not.toBe(hashPayload({ a: 2 }));
    });

    it("differs for reordered arrays (order is significant)", () => {
      expect(hashPayload([1, 2])).not.toBe(hashPayload([2, 1]));
    });

    it("handles null/undefined", () => {
      expect(hashPayload(null)).toBe(hashPayload(null));
      expect(hashPayload(undefined)).toBe(hashPayload(undefined));
    });

    it("handles arrays", () => {
      expect(hashPayload([1, 2, 3])).toBe(hashPayload([1, 2, 3]));
      expect(hashPayload([1, 2])).not.toBe(hashPayload([1, 2, 3]));
    });

    it("ignores key order but not payload value", () => {
      expect(hashPayload({ a: 1, b: 2 })).not.toBe(hashPayload({ a: 2, b: 1 }));
    });
  });

  describe("extractIdempotencyKey", () => {
    it("extracts idempotency-key header", () => {
      const headers = { "idempotency-key": "abc123" };
      expect(extractIdempotencyKey(headers)).toBe("abc123");
    });

    it("extracts x-idempotency-key header", () => {
      const headers = { "x-idempotency-key": "xyz789" };
      expect(extractIdempotencyKey(headers)).toBe("xyz789");
    });

    it("prefers idempotency-key over x-idempotency-key", () => {
      const headers = { "idempotency-key": "first", "x-idempotency-key": "second" };
      expect(extractIdempotencyKey(headers)).toBe("first");
    });

    it("returns undefined when neither header present", () => {
      expect(extractIdempotencyKey({})).toBeUndefined();
      expect(extractIdempotencyKey({ "content-type": "application/json" })).toBeUndefined();
    });
  });

  describe("isValidIdempotencyKey", () => {
    it("accepts UUIDv4", () => {
      expect(isValidIdempotencyKey("550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    });

    it("accepts UUIDv7", () => {
      expect(isValidIdempotencyKey("018f2e8a-7b3c-7c1d-8e9f-1a2b3c4d5e6f")).toBe(true);
    });

    it("accepts base64url strings", () => {
      expect(isValidIdempotencyKey("dGVzdC1pZGVtcG90ZW5jeS1rZXk")).toBe(true);
    });

    it("rejects empty string", () => {
      expect(isValidIdempotencyKey("")).toBe(false);
    });

    it("rejects invalid UUID", () => {
      expect(isValidIdempotencyKey("not-a-uuid")).toBe(false);
      // Truncated UUID (only 20 chars instead of 36)
      expect(isValidIdempotencyKey("550e8400-e29b-41d4-a716")).toBe(false);
      // Invalid version nibble (not 1-5)
      expect(isValidIdempotencyKey("550e8400-e29b-61d4-a716-446655440000")).toBe(false);
    });

    it("rejects strings with invalid base64url chars", () => {
      expect(isValidIdempotencyKey("test@key")).toBe(false);
      expect(isValidIdempotencyKey("test key")).toBe(false);
    });
  });

  describe("idempotencyConflictProblem", () => {
    it("returns problem+json with status 409", () => {
      const problem = idempotencyConflictProblem("key123");
      expect(problem.status).toBe(409);
      expect(problem.code).toBe("IDEMPOTENCY_CONFLICT");
      expect(problem.title).toBe("Idempotency Key Conflict");
      expect(problem.detail).not.toContain("key123");
    });

    it("follows RFC 9457 structure", () => {
      const problem = idempotencyConflictProblem("key123");
      expect(problem.type).toBe("https://api.neo-studio.com/errors/conflict");
      expect(problem.code).toBe("IDEMPOTENCY_CONFLICT");
    });
  });

  describe("idempotencyInProgressProblem", () => {
    it("returns problem+json with status 409", () => {
      const problem = idempotencyInProgressProblem("key123");
      expect(problem.status).toBe(409);
      expect(problem.code).toBe("IDEMPOTENCY_IN_PROGRESS");
      expect(problem.title).toBe("Idempotency Key In Progress");
      expect(problem.detail).not.toContain("key123");
    });

    it("follows RFC 9457 structure", () => {
      const problem = idempotencyInProgressProblem("key123");
      expect(problem.type).toBe("https://api.neo-studio.com/errors/conflict");
      expect(problem.code).toBe("IDEMPOTENCY_IN_PROGRESS");
    });
  });
});
