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

/** Shape of a stored idempotency record. */
export interface IdempotencyRecord {
  readonly key: string;
  readonly payloadHash: string;
  readonly response: unknown;
  readonly statusCode: number;
  readonly createdAt: number; // ms since epoch
}

/** Result of an idempotency check. */
export type IdempotencyResult =
  | { readonly status: "new"; record: undefined }
  | { readonly status: "replay"; record: IdempotencyRecord }
  | { readonly status: "conflict"; record: IdempotencyRecord };

/** In-memory store for idempotency keys (replace with Redis in production). */
export class InMemoryIdempotencyStore {
  private readonly _store = new Map<string, IdempotencyRecord>();
  private readonly ttlMs: number;

  constructor(ttlMs = 86_400_000) {
    this.ttlMs = ttlMs;
  }

  /** Check if a key exists and whether it matches the current payload. */
  async check(key: string, payloadHash: string): Promise<IdempotencyResult> {
    const record = this._store.get(key);
    if (!record) return { status: "new", record: undefined };
    if (record.payloadHash !== payloadHash) {
      return { status: "conflict", record };
    }
    return { status: "replay", record };
  }

  /** Store a completed response for the key. */
  async store(
    key: string,
    payloadHash: string,
    response: unknown,
    statusCode: number,
  ): Promise<void> {
    const record: IdempotencyRecord = {
      key,
      payloadHash,
      response,
      statusCode,
      createdAt: Date.now(),
    };
    this._store.set(key, record);
  }

  /** Remove expired entries (call periodically). */
  async cleanup(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [key, record] of this._store.entries()) {
      if (now - record.createdAt > this.ttlMs) {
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

/** Compute a hash of the request payload for idempotency. */
export function hashPayload(payload: unknown): string {
  const str = JSON.stringify(payload ?? "null");
  // Simple hash for in-memory store; production would use crypto.subtle.digest
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

/** Extract idempotency key from headers. */
export function extractIdempotencyKey(headers: Record<string, string>): string | undefined {
  return headers["idempotency-key"] ?? headers["x-idempotency-key"];
}

/** Validate idempotency key format (UUID or base64url). */
export function isValidIdempotencyKey(key: string): boolean {
  // Accept UUID (v1-v5, v7) or base64url-encoded string
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-57][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  // Check if it looks like a UUID (has 4 hyphens in the right places)
  const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key);
  if (looksLikeUuid) {
    return uuidRegex.test(key);
  }
  // If it has hyphens but isn't a valid UUID format, reject it
  if (key.includes("-")) {
    return false;
  }
  // Base64url: no hyphens, 22+ chars, only alphanumeric + underscore + hyphen
  const base64UrlRegex = /^[A-Za-z0-9_-]{22,}$/;
  return base64UrlRegex.test(key);
}

/** Problem+json for idempotency conflict. */
export function idempotencyConflictProblem(key: string): ReturnType<typeof problemJson> {
  return problemJson(409, "IDEMPOTENCY_CONFLICT", "Idempotency Key Conflict", {
    detail: `Idempotency key ${key} was already used with a different payload`,
  });
}
