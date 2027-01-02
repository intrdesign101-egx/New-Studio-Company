import { describe, expect, it } from "vitest";
import {
  createEventEnvelope,
  outboxPublishProblem,
  publishOutboxBatch,
  type OutboxPublisher,
  type OutboxRepository,
} from "./outbox.js";
import { OUTBOX_COLUMNS, outboxCreateTableSql, outboxIndexSql } from "./outbox-schema.js";

describe("outbox", () => {
  it("creates a valid event envelope", () => {
    const env = createEventEnvelope({
      id: "evt-1",
      type: "identity.user.created",
      version: "1.0",
      occurredAt: "2027-01-01T00:00:00Z",
      tenantId: "t-1",
      actor: null,
      correlationId: "cid-1",
      producer: "identity",
      payload: { userId: "u1" },
    });
    expect(env.type).toBe("identity.user.created");
    expect(env.payload).toEqual({ userId: "u1" });
  });

  it("throws on invalid event type", () => {
    expect(() =>
      createEventEnvelope({
        id: "evt-1",
        type: "Invalid Type",
        version: "1.0",
        occurredAt: "2027-01-01T00:00:00Z",
        tenantId: "t-1",
        actor: null,
        correlationId: "cid-1",
        producer: "identity",
        payload: {},
      }),
    ).toThrow();
  });

  it("builds outbox publish problem", () => {
    const p = outboxPublishProblem("broker down");
    expect(p.code).toBe("OUTBOX_PUBLISH_FAILED");
    expect(p.detail).toBe("broker down");
    expect(p.status).toBe(502);
  });

  it("publishes a batch and marks published rows", async () => {
    const rows = [
      {
        id: "1",
        eventType: "identity.user.created",
        eventVersion: "1.0",
        payload: { a: 1 },
        tenantId: "t-1",
        actor: null,
        correlationId: "c1",
        occurredAt: "2027-01-01T00:00:00Z",
        publishedAt: null,
        attempts: 0,
        lastError: null,
      },
      {
        id: "2",
        eventType: "identity.user.deleted",
        eventVersion: "1.0",
        payload: { a: 2 },
        tenantId: "t-1",
        actor: null,
        correlationId: "c2",
        occurredAt: "2027-01-01T00:00:00Z",
        publishedAt: null,
        attempts: 0,
        lastError: null,
      },
    ];
    const published: string[] = [];
    const producers: string[] = [];
    const publisher: OutboxPublisher = {
      publish: async (env) => {
        published.push(env.type);
        producers.push(env.producer);
      },
    };
    let failedId: string | undefined;
    const repository: OutboxRepository = {
      fetchUnpublished: async () => rows,
      markPublished: async (ids) => {
        failedId = ids.join(",");
      },
      markFailed: async (id, _err) => {
        failedId = `failed:${id}`;
      },
    };
    const result = await publishOutboxBatch(repository, publisher, "test-service", 10);
    expect(result.published).toBe(2);
    expect(result.failed).toBe(0);
    expect(published).toEqual(["identity.user.created", "identity.user.deleted"]);
    expect(failedId).toBe("1,2");
    // The real service name (not a placeholder) is the producer on every envelope.
    expect(producers).toEqual(["test-service", "test-service"]);
  });

  it("records failures and marks rows failed", async () => {
    const row = {
      id: "3",
      eventType: "identity.user.created",
      eventVersion: "1.0",
      payload: {},
      tenantId: "t-1",
      actor: null,
      correlationId: "c",
      occurredAt: "2027-01-01T00:00:00Z",
      publishedAt: null,
      attempts: 0,
      lastError: null,
    };
    const publisher: OutboxPublisher = {
      publish: async () => {
        throw new Error("broker down");
      },
    };
    const failed: string[] = [];
    const repository: OutboxRepository = {
      fetchUnpublished: async () => [row],
      markPublished: async () => {
        throw new Error("should not be called");
      },
      markFailed: async (id, err) => {
        failed.push(`${id}:${err}`);
      },
    };
    const result = await publishOutboxBatch(repository, publisher, "test-service", 10);
    expect(result.published).toBe(0);
    expect(result.failed).toBe(1);
    expect(result.errors).toEqual(["broker down"]);
    expect(failed).toEqual(["3:broker down"]);
  });
});

describe("outbox schema helper", () => {
  it("creates the canonical outbox table with all required columns", () => {
    const sql = outboxCreateTableSql("outbox");
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS outbox");
    for (const col of OUTBOX_COLUMNS) {
      expect(sql).toContain(col.name);
    }
    expect(sql).toContain("PRIMARY KEY");
  });

  it("creates a partial index for unpublished rows", () => {
    const sql = outboxIndexSql("outbox");
    expect(sql).toContain("published_at IS NULL");
  });

  it("uses a custom table name when provided", () => {
    expect(outboxCreateTableSql("outbox_v2")).toContain("outbox_v2");
  });
});
