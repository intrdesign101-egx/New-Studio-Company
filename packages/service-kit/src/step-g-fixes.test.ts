import "reflect-metadata";
import { Body, Controller, Module, Post } from "@nestjs/common";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { bootstrapService } from "./framework/bootstrap.js";
import { ZodValidationPipe } from "./framework/zod-validation.pipe.js";
import { loadServiceConfig } from "./config.js";
import { InMemoryIdempotencyStore, isValidIdempotencyKey } from "./idempotency.js";
import { runShutdown } from "./shutdown.js";

class EchoController {
  @Post()
  echo(@Body(new ZodValidationPipe(z.object({ name: z.string() }))) body: unknown): unknown {
    return body;
  }
}
Controller("echo")(EchoController);
class Root {}
Module({ controllers: [EchoController] })(Root);

async function withApp(
  probe: () => Promise<void>,
  run: (url: string) => Promise<void>,
): Promise<void> {
  const app = await bootstrapService({
    serviceName: "t",
    port: 0,
    logLevel: "error",
    rootModule: Root,
    readinessProbes: [{ name: "database", check: probe }],
  });
  const { port } = app.getHttpServer().address() as { port: number };
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await app.close();
  }
}

const post = (url: string, body: string): Promise<Response> =>
  fetch(`${url}/echo`, { method: "POST", headers: { "content-type": "application/json" }, body });

afterEach(() => vi.useRealTimers());

describe("HTTP behaviour", () => {
  it("reports readiness from its probes", async () => {
    await withApp(
      () => Promise.resolve(),
      async (url) => {
        expect((await fetch(`${url}/health/ready`)).status).toBe(200);
      },
    );
    await withApp(
      () => Promise.reject(new Error("postgres://user:secret@db")),
      async (url) => {
        const res = await fetch(`${url}/health/ready`);
        const text = await res.text();
        expect(res.status).toBe(503);
        expect(text).toContain('"database":"unhealthy"');
        expect(text).not.toContain("secret");
        expect((await fetch(`${url}/health/live`)).status).toBe(200);
      },
    );
  }, 20_000);

  it("validates bodies strictly and answers with catalogue errors", async () => {
    await withApp(
      () => Promise.resolve(),
      async (url) => {
        expect((await post(url, '{"name":"a"}')).status).toBe(201);
        const extra = await post(url, '{"name":"a","role":"admin"}');
        expect(extra.status).toBe(400);
        expect(await extra.json()).toMatchObject({
          type: "https://api.neo-studio.com/errors/invalid-input",
          code: "INVALID_INPUT",
        });
        expect(await (await post(url, "{}")).json()).toMatchObject({
          invalidParams: [{ name: "name" }],
        });
        expect(await (await post(url, "{bad")).json()).toMatchObject({
          title: "Invalid Input",
        });
      },
    );
  }, 20_000);

  it("keeps the caller's x-correlation-id", async () => {
    await withApp(
      () => Promise.resolve(),
      async (url) => {
        const res = await fetch(`${url}/health/live`, {
          headers: { "x-correlation-id": "abc-123" },
        });
        expect(res.headers.get("x-correlation-id")).toBe("abc-123");
      },
    );
  }, 20_000);
});

describe("helpers", () => {
  it("reads a port given as an environment string", () => {
    const config = loadServiceConfig({
      apiUrl: "https://x.example",
      environment: "production",
      port: "8080",
    });
    expect(config.port).toBe(8080);
  });

  it("accepts base64url keys containing a hyphen", () => {
    expect(isValidIdempotencyKey("q1w2e3r4t5y6-u7i8o9p0a_s")).toBe(true);
    expect(isValidIdempotencyKey("550e8400-e29b-41d4-a716")).toBe(false);
  });

  it("leaves no shutdown timer running", async () => {
    vi.useFakeTimers();
    await runShutdown([{ name: "a", run: (): Promise<void> => Promise.resolve() }]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("drops expired idempotency records without being asked", async () => {
    vi.useFakeTimers();
    const store = new InMemoryIdempotencyStore(1_000);
    await store.reserve("old", "h");
    vi.advanceTimersByTime(61_000);
    await store.reserve("new", "h");
    expect(store.size()).toBe(1);
  });
});
