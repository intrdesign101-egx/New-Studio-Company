import { describe, expect, it } from "vitest";

import { serviceName } from "./api/index.js";
import type { IdempotencyKey } from "./business/index.js";

describe("identity service skeleton", () => {
  it("exposes the canonical service name", () => {
    expect(serviceName).toBe("identity");
  });

  it("types idempotency keys as non-empty strings", () => {
    // Type-level check compiled by tsc; this assertion keeps the import live.
    const key: IdempotencyKey = "0190f2c1-7a3e-7b2c-9d1e-000000000001";
    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThan(0);
  });
});
