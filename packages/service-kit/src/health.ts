/**
 * Health module for service-kit.
 *
 * Pure TS helpers for /health/live and /health/ready responses.
 * The NestJS controller (in the service) delegates to these.
 */
import type { HealthStatus } from "./index.js";

/** A dependency probe result. */
export interface DependencyCheck {
  readonly name: string;
  readonly ok: boolean;
  readonly detail?: string;
}

/** Build a liveness status (process up). */
export function buildLiveStatus(version: string, startedAt: number): HealthStatus {
  return {
    status: "ok",
    version,
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    checks: { process: "ok" },
  };
}

/** Build a readiness status from dependency checks. */
export function buildReadyStatus(
  version: string,
  startedAt: number,
  checks: readonly DependencyCheck[],
): HealthStatus {
  const checkMap: Record<string, "ok" | "degraded" | "unhealthy"> = {};
  let overall: "ok" | "degraded" | "unhealthy" = "ok";
  for (const c of checks) {
    checkMap[c.name] = c.ok ? "ok" : "unhealthy";
    if (!c.ok) overall = "unhealthy";
  }
  return {
    status: overall,
    version,
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    checks: checkMap,
  };
}

/** HTTP status code for a health status (200 ok/degraded, 503 unhealthy). */
export function healthHttpStatus(status: HealthStatus["status"]): number {
  return status === "unhealthy" ? 503 : 200;
}
