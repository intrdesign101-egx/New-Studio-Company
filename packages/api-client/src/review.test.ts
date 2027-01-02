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
