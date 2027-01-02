/**
 * Transactional outbox types and publisher (ADR-0008).
 *
 * Pure TS: no framework or ORM imports. The Drizzle schema lives in the
 * service's `db/` (L5); this module defines the event envelope, the outbox
 * row shape, and the publisher contract.
 */
import { problemJson, type ProblemDetails } from "@neo-studio/contracts";

/** Who caused the event. `null` for system-initiated events. */
export interface EventActor {
  readonly userId: string;
  readonly role: string;
}

/** Event envelope (see docs/03-architecture/EVENTS.md). */
export interface EventEnvelope<TPayload> {
  readonly id: string; // UUIDv7 event id
  readonly type: string; // `<service>.<entity>.<action>`
  readonly version: string; // MAJOR.MINOR
  readonly occurredAt: string; // ISO 8601 UTC
  readonly tenantId: string;
  readonly actor: EventActor | null;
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
  readonly tenantId: string;
  readonly actor: EventActor | null;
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
  readonly tenantId: string;
  readonly actor: EventActor | null;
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
    tenantId: options.tenantId,
    actor: options.actor,
    correlationId: options.correlationId,
    producer: options.producer,
    payload: options.payload,
  };
  return envelope;
}

/** Build a problem+json body for an outbox publish failure (log-safe, no stack). */
export function outboxPublishProblem(detail: string): ProblemDetails {
  return problemJson(502, "OUTBOX_PUBLISH_FAILED", "Outbox Publish Failed", { detail });
}

/** Publish a batch of unpublished outbox rows via the publisher port.
 *
 * `producer` is the service name written into the event envelope's
 * `producer` field (must be the real service name, never a placeholder).
 */
export async function publishOutboxBatch(
  repository: OutboxRepository,
  publisher: OutboxPublisher,
  producer: string,
  limit = 50,
): Promise<OutboxPublishResult> {
  const rows = await repository.fetchUnpublished(limit);
  let published = 0;
  let failed = 0;
  const errors: string[] = [];
  const publishedIds: string[] = [];
  for (const row of rows) {
    try {
      const envelope: EventEnvelope<unknown> = {
        id: row.id,
        type: row.eventType,
        version: row.eventVersion,
        occurredAt: row.occurredAt,
        tenantId: row.tenantId,
        actor: row.actor,
        correlationId: row.correlationId,
        producer,
        payload: row.payload,
      };
      await publisher.publish(envelope);
      publishedIds.push(row.id);
      published++;
    } catch (err) {
      failed++;
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(msg);
      await repository.markFailed(row.id, msg);
    }
  }
  if (publishedIds.length > 0) {
    await repository.markPublished(publishedIds);
  }
  return { published, failed, errors };
}
