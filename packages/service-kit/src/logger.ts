/**
 * Pino logger configuration for service-kit.
 *
 * Pure TS: no framework or ORM imports (ADR-0017). Provides redaction
 * rules for secrets/PII and a validated log-level helper. The actual
 * pino instance is constructed by the service using the options returned
 * by `buildLoggerOptions`.
 */
export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

/** Fields that must never appear in logs (secrets + PII). */
export const REDACTED_FIELDS: readonly string[] = [
  "password",
  "passwordHash",
  "token",
  "accessToken",
  "refreshToken",
  "secret",
  "apiKey",
  "nationalId",
  "national_id",
  "authorization",
  "cookie",
  "ssn",
  "creditCard",
];

/** Build redact paths for pino (dot + wildcard forms). */
export function redactPaths(): string[] {
  const paths: string[] = [];
  for (const field of REDACTED_FIELDS) {
    paths.push(field);
    paths.push(`*.${field}`);
    paths.push(`req.headers.${field}`);
    paths.push(`res.headers.${field}`);
  }
  return paths;
}

/** Validate a log level string. */
export function parseLogLevel(input: unknown): LogLevel {
  const allowed: LogLevel[] = ["debug", "info", "warn", "error", "fatal"];
  if (typeof input !== "string" || !allowed.includes(input as LogLevel)) {
    throw new Error(`Invalid log level: ${String(input)}`);
  }
  return input as LogLevel;
}

/** Options handed to pino at construction time. */
export interface LoggerOptions {
  readonly level: LogLevel;
  readonly redact: { readonly paths: string[]; readonly censor: string };
  readonly base: Readonly<Record<string, string>>;
}

/** Build pino logger options with secret/PII redaction enabled. */
export function buildLoggerOptions(
  level: LogLevel,
  serviceName: string,
  correlationId?: string,
): LoggerOptions {
  return {
    level,
    redact: { paths: redactPaths(), censor: "[REDACTED]" },
    base: {
      service: serviceName,
      ...(correlationId !== undefined ? { correlationId } : {}),
    },
  };
}
