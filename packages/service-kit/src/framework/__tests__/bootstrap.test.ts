import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { Module, Controller, Get } from "@nestjs/common";
import { bootstrapService } from "../bootstrap.js";

class HealthController {
  live(): { status: string } {
    return { status: "ok" };
  }
  ready(): { status: string } {
    return { status: "ok" };
  }
}
const liveDescriptor = Object.getOwnPropertyDescriptor(HealthController.prototype, "live");
const readyDescriptor = Object.getOwnPropertyDescriptor(HealthController.prototype, "ready");
if (liveDescriptor === undefined || readyDescriptor === undefined) {
  throw new Error("HealthController methods not found");
}
Get("live")(HealthController.prototype, "live", liveDescriptor);
Get("ready")(HealthController.prototype, "ready", readyDescriptor);
Controller("health")(HealthController);

class AppModule {}
Module({ controllers: [HealthController] })(AppModule);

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
      expect(await liveRes.json()).toEqual({ status: "ok" });
      expect(await readyRes.json()).toEqual({ status: "ok" });
    } finally {
      await app.close();
    }
  }, 20_000);
});
