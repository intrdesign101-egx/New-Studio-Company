import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { Module } from "@nestjs/common";
import type { ArgumentsHost, CallHandler, ExecutionContext } from "@nestjs/common";
import { firstValueFrom, of } from "rxjs";
import { IdempotencyInterceptor } from "./framework/idempotency-interceptor.js";
import { ProblemExceptionFilter } from "./framework/problem-exception-filter.js";
import { bootstrapService } from "./framework/bootstrap.js";
import { idempotencyConflictProblem, idempotencyInProgressProblem } from "./idempotency.js";

const KEY = "0190a000-0000-7000-8000-000000000001";

function ctx(): ExecutionContext {
  const request = { method: "POST", url: "/x", headers: { "idempotency-key": KEY }, body: {} };
  const http = { getRequest: (): object => request };
  return { switchToHttp: (): object => http } as unknown as ExecutionContext;
}
const handler = (v: unknown): CallHandler => ({
  handle: (): ReturnType<CallHandler["handle"]> => of(v),
});

function host(log: { error: () => void }): ArgumentsHost {
  const response = {
    header: (): void => undefined,
    status: (): { send: () => void } => ({ send: (): void => undefined }),
  };
  const http = {
    getResponse: (): object => response,
    getRequest: (): object => ({ log }),
  };
  return { switchToHttp: (): object => http } as unknown as ArgumentsHost;
}

describe("idempotency without an authenticated user", () => {
  it("never replays one caller's response to another", async () => {
    const interceptor = new IdempotencyInterceptor();
    await firstValueFrom(interceptor.intercept(ctx(), handler("first")));
    expect(await firstValueFrom(interceptor.intercept(ctx(), handler("second")))).toBe("second");
  });
  it("does not echo the internal scoped key in problems", () => {
    for (const build of [idempotencyConflictProblem, idempotencyInProgressProblem]) {
      expect(JSON.stringify(build("tenant-1:user-1:POST:/x:k"))).not.toContain("user-1");
    }
  });
});

describe("server errors are logged", () => {
  it("logs 500s but not 404s", () => {
    const log = { error: vi.fn() };
    const filter = new ProblemExceptionFilter();
    filter.catch(new Error("db down"), host(log));
    expect(log.error).toHaveBeenCalledTimes(1);
    filter.catch(Object.assign(new Error("nope"), { statusCode: 404 }), host(log));
    expect(log.error).toHaveBeenCalledTimes(1);
  });
});

describe("request id", () => {
  it("echoes a safe incoming id and replaces an unsafe one", async () => {
    class Root {}
    Module({})(Root);
    const app = await bootstrapService({
      serviceName: "t",
      port: 0,
      logLevel: "error",
      rootModule: Root,
    });
    const { port } = app.getHttpServer().address() as { port: number };
    const url = `http://127.0.0.1:${port}/health/live`;
    try {
      const ok = await fetch(url, { headers: { "x-request-id": "abc-123" } });
      expect(ok.headers.get("x-request-id")).toBe("abc-123");
      const bad = await fetch(url, { headers: { "x-request-id": "a b<script>" } });
      expect(bad.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    } finally {
      await app.close();
    }
  }, 20_000);
});
