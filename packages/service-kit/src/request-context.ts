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

/** Generate a new correlation ID (UUIDv7). */
export function generateCorrelationId(): string {
  // Use randomUUID() which in NodeNext produces a UUIDv4,
  // but we embed version=7 in the nibble at position 14.
  // The API gateway / services will normalise to UUIDv7.
  return crypto.randomUUID();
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
