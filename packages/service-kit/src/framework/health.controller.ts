import { Controller, Get, Res } from "@nestjs/common";
import {
  buildLiveStatus,
  buildReadyStatus,
  healthHttpStatus,
  type DependencyCheck,
} from "../health.js";
import type { HealthStatus } from "../index.js";

const VERSION = "0.0.0";
const STARTED_AT = Date.now();
const DEFAULT_PROBE_TIMEOUT_MS = 2_000;

/** A dependency readiness probe. It resolves when healthy and rejects otherwise. */
export interface ReadinessProbe {
  readonly name: string;
  readonly check: () => Promise<void>;
}

async function runProbe(probe: ReadinessProbe, timeoutMs: number): Promise<DependencyCheck> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      probe.check(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("probe timeout")), timeoutMs);
      }),
    ]);
    return { name: probe.name, ok: true };
  } catch {
    // The reason stays out of the response; it may contain connection details.
    return { name: probe.name, ok: false };
  } finally {
    clearTimeout(timer);
  }
}

interface StatusReply {
  status(code: number): unknown;
}

export interface HealthControllerShape {
  live(): HealthStatus;
  ready(reply: StatusReply): Promise<HealthStatus>;
}

export function createHealthController(
  probes: readonly ReadinessProbe[] = [],
  timeoutMs = DEFAULT_PROBE_TIMEOUT_MS,
): new () => HealthControllerShape {
  class HealthController {
    @Get("live")
    live(): HealthStatus {
      return buildLiveStatus(VERSION, STARTED_AT);
    }

    @Get("ready")
    async ready(@Res({ passthrough: true }) reply: StatusReply): Promise<HealthStatus> {
      const checks = await Promise.all(probes.map((probe) => runProbe(probe, timeoutMs)));
      const result = buildReadyStatus(VERSION, STARTED_AT, checks);
      reply.status(healthHttpStatus(result.status));
      return result;
    }
  }
  Controller("health")(HealthController);
  return HealthController;
}

export const HealthController = createHealthController();
