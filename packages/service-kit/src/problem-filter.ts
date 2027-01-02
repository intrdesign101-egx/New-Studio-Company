/**
 * Problem+JSON exception filter for service-kit.
 *
 * Implements RFC 9457 problem+json responses without leaking internals.
 * Pure TS: no framework imports (ADR-0017, L3/L4).
 */
import { problemJson, type ProblemDetails } from "@neo-studio/contracts";

/** Shape of an error thrown by business logic that should become a problem+json. */
export interface BusinessError {
  readonly code: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
}

/** Check if an error is a BusinessError. */
export function isBusinessError(err: unknown): err is BusinessError {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    "title" in err &&
    "status" in err &&
    typeof (err as Record<string, unknown>).code === "string" &&
    typeof (err as Record<string, unknown>).title === "string" &&
    typeof (err as Record<string, unknown>).status === "number"
  );
}

/** Convert any thrown value to a ProblemDetails object. */
export function toProblemDetails(err: unknown, statusOverride?: number): ProblemDetails {
  const defaultStatus = statusOverride ?? 500;

  // BusinessError (pure TS errors) preserve their own code/title/status.
  if (isBusinessError(err)) {
    const options: { readonly detail?: string; readonly instance?: string } = {
      ...(err.detail !== undefined ? { detail: err.detail } : {}),
      ...(err.instance !== undefined ? { instance: err.instance } : {}),
    };
    return problemJson(err.status, err.code, err.title, options);
  }

  // NestJS HttpException wraps a problem+json body created via problemJson.
  // Preserve its real status/title/code instead of collapsing to INTERNAL_ERROR.
  if (
    err !== null &&
    typeof err === "object" &&
    "getStatus" in err &&
    typeof (err as { getStatus: unknown }).getStatus === "function" &&
    "getResponse" in err &&
    typeof (err as { getResponse: unknown }).getResponse === "function"
  ) {
    const response = (err as { getResponse: () => unknown }).getResponse();
    if (
      response !== null &&
      typeof response === "object" &&
      "status" in response &&
      "title" in response &&
      "code" in response
    ) {
      const r = response as {
        status: number;
        title: string;
        code: string;
        detail?: string;
        instance?: string;
      };
      return problemJson(r.status, r.code, r.title, {
        ...(r.detail !== undefined ? { detail: r.detail } : {}),
        ...(r.instance !== undefined ? { instance: r.instance } : {}),
      });
    }
    const status = (err as { getStatus: () => number }).getStatus();
    // Map common HTTP statuses to canonical problem codes/titles instead of
    // leaking "HTTP_ERROR" / raw framework messages.
    if (status === 404) {
      return problemJson(404, "NOT_FOUND", "Not Found");
    }
    if (status === 409) {
      return problemJson(409, "CONFLICT", "Conflict");
    }
    return problemJson(status, "HTTP_ERROR", (err as { message?: string }).message || "Http Error");
  }

  // Fastify/NestJS route-not-found surfaces as an Error with statusCode 404.
  if (err instanceof Error) {
    const statusCode = (err as { statusCode?: unknown }).statusCode;
    if (statusCode === 404) {
      return problemJson(404, "NOT_FOUND", "Not Found");
    }
  }

  // Known error types we can surface safely
  if (err instanceof Error) {
    return problemJson(defaultStatus, "INTERNAL_ERROR", "Internal Server Error");
  }

  // Unknown/primitive error
  return problemJson(defaultStatus, "INTERNAL_ERROR", "Internal Server Error");
}

/** Filter options for the problem filter. */
export interface ProblemFilterOptions {
  /** Whether to include the exception stack trace in development. */
  readonly includeStack?: boolean;
  /** Environment identifier. */
  readonly environment: "development" | "staging" | "production";
}

/** Default filter options by environment. */
export function defaultProblemFilterOptions(
  environment: "development" | "staging" | "production",
): ProblemFilterOptions {
  return { environment, includeStack: environment === "development" };
}
