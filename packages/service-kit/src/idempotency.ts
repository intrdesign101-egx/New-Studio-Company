/**
 * Idempotency interceptor for service-kit.
 *
 * Ensures duplicate requests with the same idempotency key return the same
 * response without re-executing the handler. Also prevents reuse of a key
 * with a different payload (concurrency protection).
 *
 * Pure TS: no framework imports (ADR-0017, L3/L4).
 */
import { problemJson } from "@neo-studio/contracts";
import { createHash } from "node:crypto";

/** Shape of a stored idempotency record. */
export interface IdempotencyRecord {
  readonly key: string;
  readonly payloadHash: string;
  readonly response: unknown;
  readonly statusCode: number;
  readonly createdAt: number; // ms since epoch
  readonly expiresAt: number; // ms since epoch
  readonly status: "in-progress" | "completed"; // tracks handler execution state
}

/** Result of an idempotency check. */
export type IdempotencyResult =
  | { readonly status: "new"; record: undefined }
  | { readonly status: "in-progress"; record: IdempotencyRecord }
  | { readonly status: "replay"; record: IdempotencyRecord }
  | { readonly status: "conflict"; record: IdempotencyRecord };

/** In-memory store for idempotency keys (replace with Redis in production). */
export class InMemoryIdempotencyStore {
  private readonly _store = new Map<string, IdempotencyRecord>();
  private readonly ttlMs: number;

  constructor(ttlMs = 86_400_000) {
    this.ttlMs = ttlMs;
  }

  /** Check if a key exists and whether it matches the current payload. Enforces TTL on read. */
  async check(key: string, payloadHash: string): Promise<IdempotencyResult> {
    const record = this._store.get(key);
    if (!record) return { status: "new", record: undefined };
    if (Date.now() > record.expiresAt) {
      this._store.delete(key);
      return { status: "new", record: undefined };
    }
    if (record.payloadHash !== payloadHash) {
      return { status: "conflict", record };
    }
    if (record.status === "in-progress") {
      return { status: "in-progress", record };
    }
    return { status: "replay", record };
  }

  /** Atomically reserve a key for a payload. Returns 'reserved' when the caller owns it.
   *
   * The read-check-write is synchronous on purpose: JavaScript is single-threaded,
   * so interleaving between concurrent requests cannot happen inside this method.
   * An `await` anywhere in here would reintroduce the check-then-act race.
   */
  async reserve(
    key: string,
    payloadHash: string,
  ): Promise<IdempotencyResult | { status: "reserved" }> {
    const now = Date.now();
    const existing = this._store.get(key);
    if (existing !== undefined) {
      if (now > existing.expiresAt) {
        this._store.delete(key);
      } else if (existing.payloadHash !== payloadHash) {
        return { status: "conflict", record: existing };
      } else if (existing.status === "in-progress") {
        return { status: "in-progress", record: existing };
      } else {
        return { status: "replay", record: existing };
      }
    }
    const record: IdempotencyRecord = {
      key,
      payloadHash,
      response: undefined,
      statusCode: 0,
      createdAt: now,
      expiresAt: now + this.ttlMs,
      status: "in-progress",
    };
    this._store.set(key, record);
    return { status: "reserved" };
  }

  /** Store a completed response for the key. */
  async store(
    key: string,
    payloadHash: string,
    response: unknown,
    statusCode: number,
  ): Promise<void> {
    const now = Date.now();
    const record: IdempotencyRecord = {
      key,
      payloadHash,
      response,
      statusCode,
      createdAt: now,
      expiresAt: now + this.ttlMs,
      status: "completed",
    };
    this._store.set(key, record);
  }

  /** Release a key that was reserved but failed to complete (marks as new so it can be retried). */
  async release(key: string, payloadHash: string): Promise<void> {
    const record = this._store.get(key);
    if (record && record.payloadHash === payloadHash && record.status === "in-progress") {
      this._store.delete(key);
    }
  }

  /** Remove expired entries (call periodically). */
  async cleanup(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [key, record] of this._store.entries()) {
      if (now > record.expiresAt) {
        this._store.delete(key);
        removed++;
      }
    }
    return removed;
  }

  /** Get current store size (for testing/monitoring). */
  size(): number {
    return this._store.size;
  }
}

/** Sort object keys recursively for deterministic JSON. */
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as Record<string, unknown>).sort()) {
      out[k] = sortKeys((value as Record<string, unknown>)[k]);
    }
    return out;
  }
  return value;
}

/** Compute a SHA-256 hash of the request payload (key-sorted JSON) for idempotency. */
export function hashPayload(payload: unknown): string {
  const canonical = JSON.stringify(sortKeys(payload ?? null));
  return createHash("sha256").update(canonical).digest("hex");
}

/** Extract idempotency key from headers. */
export function extractIdempotencyKey(headers: Record<string, string>): string | undefined {
  return headers["idempotency-key"] ?? headers["x-idempotency-key"];
}

/** Validate idempotency key format (UUID or base64url). */
export function isValidIdempotencyKey(key: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-57][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
  if (looksLikeUuid) {
    return uuidRegex.test(key);
  }
  if (key.includes("-")) {
    return false;
  }
  const base64UrlRegex = /^[A-Za-z0-9_-]{22,}$/;
  return base64UrlRegex.test(key);
}

/** Problem+json for idempotency conflict. */
export function idempotencyConflictProblem(key: string): ReturnType<typeof problemJson> {
  return problemJson(409, "IDEMPOTENCY_CONFLICT", "Idempotency Key Conflict", {
    detail: `Idempotency key ${key} was already used with a different payload`,
  });
}

/** Problem+json for idempotency key currently in progress (concurrent request). */
export function idempotencyInProgressProblem(key: string): ReturnType<typeof problemJson> {
  return problemJson(409, "IDEMPOTENCY_IN_PROGRESS", "Idempotency Key In Progress", {
    detail: `Idempotency key ${key} is currently being processed by another request`,
  });
}
