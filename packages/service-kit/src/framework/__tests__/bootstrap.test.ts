import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { Module } from "@nestjs/common";
import { bootstrapService } from "../bootstrap.js";

class AppModule {}
Module({})(AppModule);

describe("bootstrapService", () => {
  it("boots the app and serves /health/live and /health/ready", async () => {
    const app = await bootstrapService({
      serviceName: "test-service",
      port: 0,
      logLevel: "info",
      rootModule: AppModule,
    });
    const addr = app.getHttpServer().address() as { port: number };
    const port = addr.port;
    const baseUrl = `http://127.0.0.1:${port}`;
    try {
      const [liveRes, readyRes] = await Promise.all([
        fetch(`${baseUrl}/health/live`),
        fetch(`${baseUrl}/health/ready`),
      ]);
      expect(liveRes.status).toBe(200);
      expect(readyRes.status).toBe(200);
      expect((await liveRes.json()) as { status: string }).toMatchObject({ status: "ok" });
      expect((await readyRes.json()) as { status: string }).toMatchObject({ status: "ok" });

      // 404 returns problem+json
      const notFoundRes = await fetch(`${baseUrl}/does-not-exist`);
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.headers.get("content-type")).toContain("application/problem+json");
      const body = (await notFoundRes.json()) as {
        type?: string;
        title?: string;
        status?: number;
        code?: string;
      };
      expect(body).toHaveProperty("status", 404);
      expect(body.title).toBe("Not Found");
      expect(body.code).toBe("NOT_FOUND");
    } finally {
      await app.close();
    }
  }, 20_000);
});
