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

/** Base URL for the platform gateway (configurable per environment). */
const BASE_URL = (() => {
  const env = typeof process === "undefined" ? undefined : process.env;
  return env?.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
})();

/** Shared Axios instance with JSON content type. */
let api: AxiosInstance;

export function getApi(): AxiosInstance {
  if (!api) {
    api = axios.create({
      baseURL: BASE_URL,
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

interface ProblemJson {
  type?: string;
  title?: string;
  status?: number;
  code?: string;
  detail?: string;
}

function toError(response: AxiosResponse | undefined, fallbackStatus: number): Error {
  const problem = (response?.data ?? {}) as ProblemJson;
  const status = problem.status ?? response?.status ?? fallbackStatus;
  return new Error(problem.title || `Request failed with status ${status}`);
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
      throw toError(err.response, err.response.status);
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

export type { AxiosRequestConfig };
