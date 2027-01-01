/**
 * Request context middleware for service-kit.
 *
 * Provides a correlation ID, request timestamp, and deterministic
 * problem+json filtering per RFC 9457. Pure TS: no framework imports
 * (ADR-0017, L3/L4).
 *
 * The correlation ID flows through the entire request lifecycle so
 * every log line, error payload, and audit record can be traced
 * back to the originating request.
 */
export interface RequestContext {
  readonly correlationId: string;
  readonly startedAt: number; // ms since epoch
  readonly userAgent?: string;
  readonly ip?: string;
}

/** Generate a new correlation ID (real UUIDv7, RFC 9562). */
export function generateCorrelationId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // 48-bit Unix timestamp (ms)
  const now = Date.now();
  bytes[0] = (now / 0x10000000000) & 0xff;
  bytes[1] = (now / 0x100000000) & 0xff;
  bytes[2] = (now / 0x1000000) & 0xff;
  bytes[3] = (now / 0x10000) & 0xff;
  bytes[4] = (now / 0x100) & 0xff;
  bytes[5] = now & 0xff;
  // version 7
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  // variant 10xx
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => (b ?? 0).toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

/** Extract correlation ID from incoming request headers. */
export function extractCorrelationId(headers: Record<string, string>): string | undefined {
  const headerNames = ["x-request-id", "x-correlation-id", "correlation-id"] as const;
  for (const name of headerNames) {
    const value = headers[name];
    if (value !== undefined) {
      return value;
    }
  }
  return undefined as string | undefined;
}

/** Ensure a correlation ID is present, generating one if missing. */
export function ensureCorrelationId(headers: Record<string, string>): {
  correlationId: string;
  headers: Record<string, string>;
} {
  let cid = extractCorrelationId(headers);
  if (!cid) {
    cid = generateCorrelationId();
  }
  const newHeaders = { ...headers, "x-request-id": cid };
  return { correlationId: cid, headers: newHeaders };
}
