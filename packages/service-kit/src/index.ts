/**
 * Shared service infrastructure.
 *
 * Current scope: configuration schema, request context, problem+json filter,
 * idempotency, health status.
 * `service-kit` stays pure TS: no framework or ORM imports (ADR-0017, L3/L4).
 */
export type { ServiceConfig } from "./config.js";
export { ServiceConfigSchema, loadServiceConfig } from "./config.js";

/**
 * Minimal interface shared by every service: how a service reports its state.
 * Implementers live in the service itself; `service-kit` stays pure TS.
 */
export interface HealthStatus {
  readonly status: "ok" | "degraded" | "unhealthy";
  readonly version: string;
  readonly uptimeSeconds: number;
  readonly checks: Readonly<Record<string, "ok" | "degraded" | "unhealthy">>;
}

/** Re-export problem+json from contracts to avoid duplication. */
export type { ProblemDetails } from "@neo-studio/contracts";
export { problemJson } from "@neo-studio/contracts";

/** Request context utilities (correlation ID, headers). */
export type { RequestContext } from "./request-context.js";
export {
  generateCorrelationId,
  extractCorrelationId,
  ensureCorrelationId,
} from "./request-context.js";

/** Problem+json filter utilities. */
export type { BusinessError, ProblemFilterOptions } from "./problem-filter.js";
export {
  isBusinessError,
  toProblemDetails,
  defaultProblemFilterOptions,
} from "./problem-filter.js";

/** Idempotency utilities. */
export type { IdempotencyRecord, IdempotencyResult, IdempotencyStore } from "./idempotency.js";
export {
  InMemoryIdempotencyStore,
  hashPayload,
  extractIdempotencyKey,
  isValidIdempotencyKey,
  idempotencyConflictProblem,
  idempotencyInProgressProblem,
  // re-export release for testing/advanced usage
  // eslint-disable-next-line no-restricted-exports
} from "./idempotency.js";

/** Logger utilities (pino options + redaction). */
export type { LogLevel, LoggerOptions } from "./logger.js";
export { REDACTED_FIELDS, redactPaths, parseLogLevel, buildLoggerOptions } from "./logger.js";

/** Health utilities. */
export { buildLiveStatus, buildReadyStatus, healthHttpStatus } from "./health.js";
export type { DependencyCheck } from "./health.js";

/** Outbox (transactional) utilities. */
export type {
  EventActor,
  EventEnvelope,
  OutboxRecord,
  OutboxPublishResult,
  OutboxPublisher,
  OutboxRepository,
} from "./outbox.js";
export { createEventEnvelope, outboxPublishProblem, publishOutboxBatch } from "./outbox.js";
export { OUTBOX_COLUMNS, outboxCreateTableSql, outboxIndexSql } from "./outbox-schema.js";
export type { OutboxColumn } from "./outbox-schema.js";

/** Graceful shutdown utilities. */
export type { ShutdownTask, ShutdownOptions } from "./shutdown.js";
export { runShutdown } from "./shutdown.js";
