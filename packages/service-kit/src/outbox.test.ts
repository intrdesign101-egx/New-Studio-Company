import { describe, expect, it } from "vitest";
import { createEventEnvelope, outboxPublishProblem } from "./outbox.js";

describe("outbox", () => {
  it("creates a valid event envelope", () => {
    const env = createEventEnvelope({
      id: "evt-1",
      type: "identity.user.created",
      version: "1.0",
      occurredAt: "2027-01-01T00:00:00Z",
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
});
