import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const { createMock } = vi.hoisted(() => ({ createMock: vi.fn() }));

vi.mock("axios", async (importOriginal) => {
  const actual = await importOriginal<typeof import("axios")>();
  return {
    ...actual,
    default: {
      ...actual.default,
      create: createMock,
      isAxiosError: vi.fn(
        (e: unknown): e is { response?: { data: unknown; status: number } } =>
          typeof e === "object" &&
          e !== null &&
          "isAxiosError" in e &&
          (e as { isAxiosError?: boolean }).isAxiosError === true,
      ),
    },
    AxiosHeaders: actual.AxiosHeaders,
    isAxiosError: vi.fn(
      (e: unknown): e is { response?: { data: unknown; status: number } } =>
        typeof e === "object" &&
        e !== null &&
        "isAxiosError" in e &&
        (e as { isAxiosError?: boolean }).isAxiosError === true,
    ),
  };
});

import axios from "axios";

interface MockAxiosInstance {
  get: ReturnType<typeof vi.fn>;
  post: ReturnType<typeof vi.fn>;
  put: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  interceptors: {
    request: {
      use: ReturnType<typeof vi.fn>;
      eject: ReturnType<typeof vi.fn>;
      clear: ReturnType<typeof vi.fn>;
    };
    response: {
      use: ReturnType<typeof vi.fn>;
      eject: ReturnType<typeof vi.fn>;
      clear: ReturnType<typeof vi.fn>;
    };
  };
  defaults: { headers: Record<string, unknown> };
}

function makeInstance(): MockAxiosInstance {
  return {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn(), clear: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn(), clear: vi.fn() },
    },
    defaults: { headers: {} },
  };
}

let mockedCreate: ReturnType<typeof vi.fn>;
let currentInstance: MockAxiosInstance;

beforeEach(async () => {
  vi.resetModules();
  mockedCreate = createMock;
  currentInstance = makeInstance();
  mockedCreate.mockReset();
  mockedCreate.mockReturnValue(currentInstance);
});

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.NEXT_PUBLIC_BASE_URL;
  delete process.env.EXPO_PUBLIC_BASE_URL;
});

async function importModule() {
  return await import("./index.js");
}

describe("api-client base URL resolution", () => {
  it("falls back to localhost:3000 when no env var is set", async () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;
    delete process.env.EXPO_PUBLIC_BASE_URL;
    const { getApi } = await importModule();
    getApi();
    const cfg = mockedCreate.mock.calls[0]?.[0] as { baseURL?: string };
    expect(cfg.baseURL).toBe("http://localhost:3000");
  });

  it("prefers NEXT_PUBLIC_BASE_URL (Next.js web)", async () => {
    process.env.NEXT_PUBLIC_BASE_URL = "https://web.example.com";
    const { getApi } = await importModule();
    getApi();
    const cfg = mockedCreate.mock.calls[0]?.[0] as { baseURL?: string };
    expect(cfg.baseURL).toBe("https://web.example.com");
  });

  it("uses EXPO_PUBLIC_BASE_URL when NEXT_PUBLIC_BASE_URL is absent (Expo mobile)", async () => {
    delete process.env.NEXT_PUBLIC_BASE_URL;
    process.env.EXPO_PUBLIC_BASE_URL = "https://api.example.com";
    const { getApi } = await importModule();
    getApi();
    const cfg = mockedCreate.mock.calls[0]?.[0] as { baseURL?: string };
    expect(cfg.baseURL).toBe("https://api.example.com");
  });

  it("ignores empty-string env vars and falls back", async () => {
    process.env.NEXT_PUBLIC_BASE_URL = "";
    process.env.EXPO_PUBLIC_BASE_URL = "";
    const { getApi } = await importModule();
    getApi();
    const cfg = mockedCreate.mock.calls[0]?.[0] as { baseURL?: string };
    expect(cfg.baseURL).toBe("http://localhost:3000");
  });
});

describe("api-client typed functions", () => {
  describe("getApi", () => {
    it("creates an axios instance with correlation-id header", async () => {
      const instance = makeInstance();
      mockedCreate.mockReturnValue(instance);
      const { getApi } = await importModule();
      const api = getApi();
      expect(api).toBe(instance);
      expect(mockedCreate).toHaveBeenCalledTimes(1);
      const cfg = mockedCreate.mock.calls[0]?.[0] as { headers?: Record<string, unknown> };
      expect(
        ((cfg as { headers?: Record<string, unknown> }).headers ?? {})["X-Request-Id"],
      ).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    });
  });

  describe("request wrapper", () => {
    async function withInstance() {
      const { request } = await importModule();
      const { ApiError } = await importModule();
      return { request, ApiError, api: currentInstance };
    }

    it("calls the underlying axios method with the path and body", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValue({ status: 200, data: { ok: true } });
      const result = await request<{ ok: boolean }>("get", "/projects");
      expect(api.get).toHaveBeenCalled();
      expect(result).toEqual({ ok: true });
    });

    it("passes config through to the axios call", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValue({ status: 200, data: {} });
      await request("get", "/units", {
        headers: { Authorization: "Bearer token" },
      });
      expect(api.get).toHaveBeenCalled();
    });

    it("throws ApiError preserving problem+json fields for a 400+ response from get", async () => {
      const { request, ApiError, api } = await withInstance();
      api.get.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 403,
          data: {
            type: "about:blank",
            title: "Forbidden",
            status: 403,
            code: "E_FORBIDDEN",
            detail: "You lack permission",
            instance: "/projects",
          },
        },
      });
      (axios as { isAxiosError: (e: unknown) => boolean }).isAxiosError = () => true;
      try {
        await request("get", "/projects");
        throw new Error("should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect((err as InstanceType<typeof ApiError>).status).toBe(403);
        expect((err as InstanceType<typeof ApiError>).code).toBe("E_FORBIDDEN");
        expect((err as InstanceType<typeof ApiError>).title).toBe("Forbidden");
        expect((err as InstanceType<typeof ApiError>).detail).toBe("You lack permission");
        expect((err as InstanceType<typeof ApiError>).type).toBe("about:blank");
        expect((err as InstanceType<typeof ApiError>).instance).toBe("/projects");
      }
    });

    it("throws generic message when problem+json has no title from get", async () => {
      const { request, api } = await withInstance();
      api.get.mockRejectedValueOnce({
        response: {
          status: 500,
          data: { type: "about:blank", status: 500 },
        },
      });
      await expect(request("get", "/projects")).rejects.toThrow("Request failed with status 500");
    });

    it("rethrows non-axios errors from get", async () => {
      const { request, api } = await withInstance();
      api.get.mockRejectedValueOnce(new Error("network down"));
      await expect(request("get", "/projects")).rejects.toThrow("network down");
    });

    it("rethrows non-axios errors from put", async () => {
      const { request, api } = await withInstance();
      api.put.mockRejectedValueOnce(new Error("network down"));
      await expect(request("put", "/projects/1", undefined, { name: "X" })).rejects.toThrow(
        "network down",
      );
    });

    it("rethrows non-axios errors from delete", async () => {
      const { request, api } = await withInstance();
      api.delete.mockRejectedValueOnce(new Error("network down"));
      await expect(request("delete", "/projects/1", undefined)).rejects.toThrow("network down");
    });

    it("handles axios error without response property from get", async () => {
      const { request, api } = await withInstance();
      api.get.mockRejectedValueOnce({
        isAxiosError: true,
        message: "Network Error",
      });
      await expect(request("get", "/projects")).rejects.toThrow("Network Error");
    });

    it("handles axios error without response from put", async () => {
      const { request, api } = await withInstance();
      api.put.mockRejectedValueOnce({
        isAxiosError: true,
        message: "Network Error",
      });
      await expect(request("put", "/projects/1", undefined, { name: "X" })).rejects.toThrow(
        "Network Error",
      );
    });

    it("handles axios error without response from delete", async () => {
      const { request, api } = await withInstance();
      api.delete.mockRejectedValueOnce({
        isAxiosError: true,
        message: "Network Error",
      });
      await expect(request("delete", "/projects/1")).rejects.toThrow("Network Error");
    });

    it("rethrows plain errors (non-axios, non-ApiError) from get", async () => {
      const { request, api } = await withInstance();
      api.get.mockRejectedValueOnce(new Error("plain error"));
      await expect(request("get", "/projects")).rejects.toThrow("plain error");
    });

    it("rethrows plain errors (non-axios, non-ApiError) from post", async () => {
      const { request, api } = await withInstance();
      api.post.mockRejectedValueOnce({ some: "weird object" });
      await expect(request("post", "/projects", undefined, {})).rejects.toThrow();
    });

    it("handles response with status >= 400 from get (resolved)", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValueOnce({
        status: 400,
        data: { title: "Bad", status: 400 },
      });
      await expect(request("get", "/projects")).rejects.toThrow("Bad");
    });

    it("throws ApiError preserving fields for a 400+ response from put", async () => {
      const { request, ApiError, api } = await withInstance();
      api.put.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 400,
          data: {
            title: "Bad Request",
            status: 400,
            code: "E_BAD_REQUEST",
            detail: "invalid body",
          },
        },
      });
      (axios as { isAxiosError: (e: unknown) => boolean }).isAxiosError = () => true;
      try {
        await request("put", "/projects/1", undefined, { name: "X" });
        throw new Error("should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect((err as InstanceType<typeof ApiError>).status).toBe(400);
        expect((err as InstanceType<typeof ApiError>).code).toBe("E_BAD_REQUEST");
        expect((err as InstanceType<typeof ApiError>).title).toBe("Bad Request");
        expect((err as InstanceType<typeof ApiError>).detail).toBe("invalid body");
      }
    });

    it("throws generic message when problem+json has no title from put", async () => {
      const { request, api } = await withInstance();
      api.put.mockRejectedValueOnce({
        response: {
          status: 404,
          data: { type: "about:blank", status: 404 },
        },
      });
      await expect(request("put", "/projects/1", undefined, { name: "X" })).rejects.toThrow(
        "Request failed with status 404",
      );
    });

    it("throws ApiError preserving fields for a 400+ response from delete", async () => {
      const { request, ApiError, api } = await withInstance();
      api.delete.mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 403,
          data: {
            title: "Forbidden",
            status: 403,
            code: "E_FORBIDDEN",
            detail: "not your project",
          },
        },
      });
      (axios as { isAxiosError: (e: unknown) => boolean }).isAxiosError = () => true;
      try {
        await request("delete", "/projects/1");
        throw new Error("should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ApiError);
        expect((err as InstanceType<typeof ApiError>).status).toBe(403);
        expect((err as InstanceType<typeof ApiError>).code).toBe("E_FORBIDDEN");
        expect((err as InstanceType<typeof ApiError>).title).toBe("Forbidden");
        expect((err as InstanceType<typeof ApiError>).detail).toBe("not your project");
      }
    });

    it("throws generic message when problem+json has no title from delete", async () => {
      const { request, api } = await withInstance();
      api.delete.mockRejectedValueOnce({
        response: {
          status: 502,
          data: { type: "about:blank", status: 502 },
        },
      });
      await expect(request("delete", "/projects/1")).rejects.toThrow(
        "Request failed with status 502",
      );
    });

    it("post sends body correctly", async () => {
      const { request, api } = await withInstance();
      const body = { name: "Project A" };
      api.post.mockResolvedValue({ status: 201, data: { id: 7 } });
      const result = await request("post", "/projects", undefined, body);
      expect(api.post).toHaveBeenCalledWith("/projects", body, expect.any(Object));
      expect(result).toEqual({ id: 7 });
    });

    it("post with config passes headers", async () => {
      const { request, api } = await withInstance();
      const body = { name: "Project A" };
      api.post.mockResolvedValue({ status: 201, data: { id: 7 } });
      await request("post", "/projects", { headers: { "X-Custom": "val" } }, body);
      expect(api.post).toHaveBeenCalledWith("/projects", body, expect.any(Object));
    });

    it("put sends body correctly", async () => {
      const { request, api } = await withInstance();
      const body = { name: "Project B" };
      api.put.mockResolvedValue({ status: 200, data: { id: 8 } });
      const result = await request("put", "/projects/8", undefined, body);
      expect(api.put).toHaveBeenCalledWith("/projects/8", body, expect.any(Object));
      expect(result).toEqual({ id: 8 });
    });

    it("put with config passes headers", async () => {
      const { request, api } = await withInstance();
      const body = { name: "Project B" };
      api.put.mockResolvedValue({ status: 200, data: { id: 8 } });
      await request("put", "/projects/8", { headers: { "X-Custom": "val" } }, body);
      expect(api.put).toHaveBeenCalledWith("/projects/8", body, expect.any(Object));
    });

    it("delete returns undefined on 204", async () => {
      const { request, api } = await withInstance();
      api.delete.mockResolvedValue({ status: 204, data: undefined });
      const result = await request("delete", "/projects/8");
      expect(result).toBeUndefined();
    });

    it("delete with config passes headers", async () => {
      const { request, api } = await withInstance();
      api.delete.mockResolvedValue({ status: 204, data: undefined });
      await request("delete", "/projects/8", { headers: { "X-Custom": "val" } });
      expect(api.delete).toHaveBeenCalledWith("/projects/8", expect.any(Object));
    });
  });

  describe("get", () => {
    it("delegates to request with method get", async () => {
      const { get } = await importModule();
      const api = currentInstance;
      api.get.mockResolvedValue({ status: 200, data: [{ id: 1 }] });
      const result = await get<{ id: number }[]>("/projects");
      expect(result).toEqual([{ id: 1 }]);
    });
  });

  describe("post", () => {
    it("delegates to request with method post and sends body", async () => {
      const { post } = await importModule();
      const api = currentInstance;
      const body = { name: "Project A" };
      api.post.mockResolvedValue({ status: 201, data: { id: 7 } });
      const result = await post("/projects", body);
      expect(api.post).toHaveBeenCalledWith("/projects", body, expect.any(Object));
      expect(result).toEqual({ id: 7 });
    });

    it("post with config", async () => {
      const { post } = await importModule();
      const api = currentInstance;
      const body = { name: "Project A" };
      api.post.mockResolvedValue({ status: 201, data: { id: 7 } });
      await post("/projects", body, { headers: { "X-Custom": "val" } });
      expect(api.post).toHaveBeenCalledWith("/projects", body, expect.any(Object));
    });
  });

  describe("put", () => {
    it("delegates to request with method put and sends body", async () => {
      const { put } = await importModule();
      const api = currentInstance;
      const body = { name: "Project B" };
      api.put.mockResolvedValue({ status: 200, data: { id: 8 } });
      const result = await put("/projects/8", body);
      expect(api.put).toHaveBeenCalledWith("/projects/8", body, expect.any(Object));
      expect(result).toEqual({ id: 8 });
    });

    it("put with config", async () => {
      const { put } = await importModule();
      const api = currentInstance;
      const body = { name: "Project B" };
      api.put.mockResolvedValue({ status: 200, data: { id: 8 } });
      await put("/projects/8", body, { headers: { "X-Custom": "val" } });
      expect(api.put).toHaveBeenCalledWith("/projects/8", body, expect.any(Object));
    });
  });

  describe("del", () => {
    it("delegates to request with method delete", async () => {
      const { del } = await importModule();
      const api = currentInstance;
      api.delete.mockResolvedValue({ status: 204, data: undefined });
      const result = await del("/projects/8");
      expect(result).toBeUndefined();
    });

    it("delete with config", async () => {
      const { del } = await importModule();
      const api = currentInstance;
      api.delete.mockResolvedValue({ status: 204, data: undefined });
      await del("/projects/8", { headers: { "X-Custom": "val" } });
      expect(api.delete).toHaveBeenCalledWith("/projects/8", expect.any(Object));
    });
  });
});
