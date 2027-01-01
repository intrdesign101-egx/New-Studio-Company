/**
 * Typed HTTP client for Neo Studio Platform.
 *
 * The only gateway path for L1 UI (apps/*). Every existing service
 * endpoint must be represented here with a typed function.
 *
 * Import rule: L1 UI talks to the gateway only via packages/api-client.
 * The gateway (L2 API) implements the handlers; this client provides
 * type-safe calls from the frontend/mobile apps.
 */
import axios, {
  AxiosHeaders,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosRequestHeaders,
  type AxiosResponse,
} from "axios";
import { type ProblemDetails } from "@neo-studio/contracts";

/** Base URL for the platform gateway (configurable per environment). */
function resolveBaseUrl(): string {
  const env =
    typeof process === "undefined"
      ? undefined
      : (process.env as Record<string, string | undefined>);
  // Next.js (web) exposes NEXT_PUBLIC_BASE_URL; Expo (mobile) exposes EXPO_PUBLIC_BASE_URL.
  const next = env?.NEXT_PUBLIC_BASE_URL;
  const expo = env?.EXPO_PUBLIC_BASE_URL;
  if (next && next.length > 0) return next;
  if (expo && expo.length > 0) return expo;
  return "http://localhost:3000";
}

/** Typed error preserving RFC 9457 problem+json fields. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly title: string;
  readonly detail?: string;
  readonly type?: string;
  readonly instance?: string;

  constructor(problem: ProblemDetails, fallbackStatus: number) {
    const status = problem.status ?? fallbackStatus;
    const title = problem.title || `Request failed with status ${status}`;
    super(title);
    this.name = "ApiError";
    this.status = status;
    this.code = problem.code;
    this.title = title;
    this.detail = problem.detail;
    this.type = problem.type;
    this.instance = problem.instance;
  }
}

/** Shared Axios instance with JSON content type. */
let api: AxiosInstance;

export function getApi(): AxiosInstance {
  if (!api) {
    api = axios.create({
      baseURL: resolveBaseUrl(),
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Request-Id": newRequestId(),
      },
    });
  }
  return api;
}

function newRequestId(): string {
  return crypto.randomUUID();
}

function withRequestId(config?: AxiosRequestConfig): AxiosRequestConfig {
  const headers = new AxiosHeaders(config?.headers as AxiosRequestHeaders | undefined);
  headers.set("X-Request-Id", newRequestId());
  return { ...config, headers };
}

function toError(response: AxiosResponse | undefined, fallbackStatus: number): ApiError {
  const problem = (response?.data ?? {}) as ProblemDetails;
  return new ApiError(problem, response?.status ?? fallbackStatus);
}

/** Request wrapper with problem+json error handling. */
export async function request<T>(
  method: "get" | "post" | "put" | "delete",
  path: string,
  config?: AxiosRequestConfig,
  body?: unknown,
): Promise<T> {
  const instance = getApi();
  try {
    let response: AxiosResponse;
    const cfg = withRequestId(config);
    if (method === "get") {
      response = await instance.get(path, cfg);
    } else if (method === "delete") {
      response = await instance.delete(path, cfg);
    } else if (method === "post") {
      response = await instance.post(path, body, cfg);
    } else {
      response = await instance.put(path, body, cfg);
    }
    if (response.status >= 400) {
      throw toError(response, response.status);
    }
    return response.data as T;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      throw toError(err.response as AxiosResponse, err.response.status);
    }
    if (err instanceof ApiError) throw err;
    // axios error without response (network)
    if (axios.isAxiosError(err)) {
      throw new Error(err.message || "Network Error");
    }
    throw err;
  }
}

export async function get<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  return request<T>("get", path, config);
}

export async function post<T, B = unknown>(
  path: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request<T>("post", path, config, body);
}

export async function put<T, B = unknown>(
  path: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request<T>("put", path, config, body);
}

export async function del<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  return request<T>("delete", path, config);
}

export type { AxiosRequestConfig, ProblemDetails };
export { ProblemDetailsSchema } from "@neo-studio/contracts";
