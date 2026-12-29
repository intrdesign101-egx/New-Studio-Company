/**
 * OpenAPI-generated typed client for Neo Studio Platform.
 *
 * The only gateway path for L1 UI (apps/*). Every existing service
 * endpoint must be represented here with a typed function.
 *
 * Import rule: L1 UI talks to the gateway only via packages/api-client.
 * The gateway (L2 API) implements the handlers; this client provides
 * type-safe calls from the frontend/mobile apps.
 *
 * Generated via: openapi-generator-cli generate -i openapi.yaml -g typescript-axios
 */
import axios, { AxiosInstance } from "axios";
import type { AxiosRequestConfig } from "axios";

/** Base URL for the platform gateway (configurable per environment). */
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

/** Shared Axios instance with correlation-id header and JSON content type. */
let api: AxiosInstance;

export function getApi(): AxiosInstance {
  if (!api) {
    api = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Request-Id": crypto.randomUUID(),
      },
    });
  }
  return api;
}

/** Request wrapper with problem+json error handling. */
export async function request<T>(
  method: "get" | "post" | "put" | "delete",
  path: string,
  config?: AxiosRequestConfig,
  body?: unknown,
): Promise<T> {
  const response = await getApi()[method](path, { body, ...config });
  if (response.status >= 400) {
    const problem = response.data as {
      type: string;
      title: string;
      status: number;
      code?: string;
      detail?: string;
    };
    throw new Error(problem.title || `Request failed with status ${response.status}`);
  }
  return response.data as T;
}

/** GET request. */
export async function get<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  return request<T>("get", path, config);
}

/** POST request. */
export async function post<T, B = unknown>(
  path: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request<T>("post", path, config, body);
}

/** PUT request. */
export async function put<T, B = unknown>(
  path: string,
  body?: B,
  config?: AxiosRequestConfig,
): Promise<T> {
  return request<T>("put", path, config, body);
}

/** DELETE request. */
export async function del<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  return request<T>("delete", path, config);
}

export type { AxiosRequestConfig };
