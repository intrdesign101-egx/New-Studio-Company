/**
 * Shared service infrastructure.
 *
 * Current scope: configuration schema, request context, problem+json filter
 * helpers and idempotency helpers. Interfaces are declared here so services can
 * depend on `service-kit` without framework or ORM imports (ADR-0017, L3/L4).
 */
export type ServiceConfig = Record<string, string>;

/**
 * Minimal interface shared by every service: how a service reports its state.
 * Implementers live in the service itself; `service-kit` stays pure TS.
 */
export interface HealthStatus {
  readonly status: "ok" | "degraded" | "unhealthy";
  readonly version: string;
  readonly uptimeSeconds: number;
  readonly checks: Readonly<Record<string, "ok" | "degraded" | "unhealthy">>;
}

/** Build a deterministic problem+json body (RFC 9457) without leaking internals. */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code: string;
}

export function problemJson(
  status: number,
  code: string,
  title: string,
  options: { readonly detail?: string; readonly instance?: string } = {},
): ProblemDetails {
  const base: ProblemDetails = { type: "about:blank", title, status, code };
  if (options.detail === undefined && options.instance === undefined) return base;
  return {
    ...base,
    ...(options.instance === undefined ? {} : { instance: options.instance }),
    ...(options.detail === undefined ? {} : { detail: options.detail }),
  };
}
