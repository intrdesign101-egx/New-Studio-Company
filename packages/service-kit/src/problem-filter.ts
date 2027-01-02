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

  // NestJS HttpException: keep a problem body built by problemJson as it is.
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
      const r = response as ProblemDetails;
      return problemJson(r.status, r.code, r.title, {
        ...(r.detail !== undefined ? { detail: r.detail } : {}),
        ...(r.instance !== undefined ? { instance: r.instance } : {}),
        ...(r.invalidParams !== undefined ? { invalidParams: r.invalidParams } : {}),
      });
    }
    return canonicalProblem((err as { getStatus: () => number }).getStatus());
  }

  // Fastify reports client errors (bad JSON, body too large, ...) with statusCode.
  if (err instanceof Error) {
    const statusCode = (err as { statusCode?: unknown }).statusCode;
    if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500) {
      return canonicalProblem(statusCode);
    }
  }

  return problemJson(defaultStatus, "INTERNAL_ERROR", "Internal Server Error");
}

const CANONICAL: Readonly<Record<number, readonly [code: string, title: string]>> = {
  400: ["INVALID_INPUT", "Invalid Input"],
  401: ["UNAUTHENTICATED", "Unauthenticated"],
  403: ["FORBIDDEN", "Forbidden"],
  404: ["NOT_FOUND", "Not Found"],
  409: ["CONFLICT", "Conflict"],
  413: ["PAYLOAD_TOO_LARGE", "Payload Too Large"],
  415: ["UNSUPPORTED_MEDIA_TYPE", "Unsupported Media Type"],
  422: ["UNPROCESSABLE", "Unprocessable"],
  429: ["TOO_MANY_REQUESTS", "Too Many Requests"],
};

/** Fixed code and title per status, so framework messages never reach the client. */
function canonicalProblem(status: number): ProblemDetails {
  const known = CANONICAL[status];
  if (known) return problemJson(status, known[0], known[1]);
  if (status >= 500) return problemJson(status, "INTERNAL_ERROR", "Internal Server Error");
  return problemJson(status, "HTTP_ERROR", "Request Failed");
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
