import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("base URL in production", () => {
  it("fails loudly instead of calling localhost", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_BASE_URL", "");
    vi.stubEnv("EXPO_PUBLIC_BASE_URL", "");
    const { getApi } = await import("./index.js");
    expect(() => getApi()).toThrow(/BASE_URL/);
  });
});

describe("health endpoints", () => {
  const body = { status: "unhealthy", version: "0.0.0", uptimeSeconds: 1, checks: {} };

  it("returns the status body for a 503 readiness answer", async () => {
    vi.resetModules();
    const client = await import("./index.js");
    client.getApi().defaults.adapter = async (config) => ({
      data: body,
      status: 503,
      statusText: "",
      headers: {},
      config,
    });
    await expect(client.getReadiness()).resolves.toEqual(body);
  });

  it("rejects a body that is not a health status", async () => {
    vi.resetModules();
    const client = await import("./index.js");
    client.getApi().defaults.adapter = async (config) => ({
      data: { nope: true },
      status: 200,
      statusText: "",
      headers: {},
      config,
    });
    await expect(client.getLiveness()).rejects.toThrow();
  });
});
