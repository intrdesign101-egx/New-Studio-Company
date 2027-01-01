/**
 * Transactional outbox types and publisher (ADR-0008).
 *
 * Pure TS: no framework or ORM imports. The Drizzle schema lives in the
 * service's `db/` (L5); this module defines the event envelope, the outbox
 * row shape, and the publisher contract.
 */
import type { ProblemDetails } from "@neo-studio/contracts";

/** Event envelope (see docs/03-architecture/EVENTS.md). */
export interface EventEnvelope<TPayload> {
  readonly id: string; // UUIDv7 event id
  readonly type: string; // `<service>.<entity>.<action>`
  readonly version: string; // MAJOR.MINOR
  readonly occurredAt: string; // ISO 8601 UTC
  readonly correlationId: string;
  readonly producer: string; // service name
  readonly payload: TPayload;
}

/** Outbox row persisted in the same DB transaction as the business change. */
export interface OutboxRecord {
  readonly id: string;
  readonly eventType: string;
  readonly eventVersion: string;
  readonly payload: unknown;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly publishedAt: string | null;
  readonly attempts: number;
  readonly lastError: string | null;
}

/** Result of publishing a batch of outbox rows. */
export interface OutboxPublishResult {
  readonly published: number;
  readonly failed: number;
  readonly errors: readonly string[];
}

/** Minimal port a data layer implements to publish to RabbitMQ. */
export interface OutboxPublisher {
  publish(envelope: EventEnvelope<unknown>): Promise<void>;
}

/** Minimal port a data layer implements to read/persist outbox rows. */
export interface OutboxRepository {
  /** Publish rows that are not yet published (oldest first). */
  fetchUnpublished(limit: number): Promise<readonly OutboxRecord[]>;
  /** Mark rows as published (retained for audit, not deleted). */
  markPublished(ids: readonly string[]): Promise<void>;
  /** Record a publish failure for a row. */
  markFailed(id: string, error: string): Promise<void>;
}

/** Build the outbox event envelope with validation of the type string. */
export function createEventEnvelope<TPayload>(options: {
  readonly id: string;
  readonly type: string;
  readonly version: string;
  readonly occurredAt: string;
  readonly correlationId: string;
  readonly producer: string;
  readonly payload: TPayload;
}): EventEnvelope<TPayload> {
  if (!/^[a-z0-9]+(\.[a-z0-9]+)*\.[a-z0-9]+$/.test(options.type)) {
    throw new Error(`Invalid event type: ${options.type}`);
  }
  const envelope: EventEnvelope<TPayload> = {
    id: options.id,
    type: options.type,
    version: options.version,
    occurredAt: options.occurredAt,
    correlationId: options.correlationId,
    producer: options.producer,
    payload: options.payload,
  };
  return envelope;
}

/** Build a problem+json body for an outbox publish failure (log-safe, no stack). */
export function outboxPublishProblem(detail: string): ProblemDetails {
  return {
    type: "about:blank",
    title: "Outbox Publish Failed",
    status: 502,
    code: "OUTBOX_PUBLISH_FAILED",
    detail,
  };
}
