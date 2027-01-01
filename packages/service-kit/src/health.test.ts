import { describe, expect, it } from "vitest";
import { buildLiveStatus, buildReadyStatus, healthHttpStatus } from "./health.js";

describe("health", () => {
  it("buildLiveStatus returns ok with process check", () => {
    const s = buildLiveStatus("1.0.0", Date.now() - 5000);
    expect(s.status).toBe("ok");
    expect(s.version).toBe("1.0.0");
    expect(s.checks.process).toBe("ok");
    expect(s.uptimeSeconds).toBeGreaterThanOrEqual(4);
  });

  it("buildReadyStatus returns ok when all deps ok", () => {
    const s = buildReadyStatus("1.0.0", Date.now(), [
      { name: "db", ok: true },
      { name: "redis", ok: true },
    ]);
    expect(s.status).toBe("ok");
    expect(s.checks.db).toBe("ok");
    expect(s.checks.redis).toBe("ok");
  });

  it("buildReadyStatus returns unhealthy when a dep fails", () => {
    const s = buildReadyStatus("1.0.0", Date.now(), [
      { name: "db", ok: true },
      { name: "rabbitmq", ok: false, detail: "connection refused" },
    ]);
    expect(s.status).toBe("unhealthy");
    expect(s.checks.rabbitmq).toBe("unhealthy");
  });

  it("healthHttpStatus maps unhealthy to 503", () => {
    expect(healthHttpStatus("unhealthy")).toBe(503);
    expect(healthHttpStatus("ok")).toBe(200);
    expect(healthHttpStatus("degraded")).toBe(200);
  });
});
