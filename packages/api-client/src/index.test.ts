import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

vi.mock("axios", () => ({
  default: {
    create: vi.fn(),
  },
}));

import axios from "axios";

type MockFn = ReturnType<typeof vi.fn>;

interface MockAxiosInstance {
  get: MockFn;
  post: MockFn;
  put: MockFn;
  delete: MockFn;
  [key: string]: unknown;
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

let mockedCreate: MockFn;

beforeEach(async () => {
  vi.resetModules();
  mockedCreate = vi.mocked(axios.create) as unknown as MockFn;
  mockedCreate.mockReset();
  mockedCreate.mockReturnValue(makeInstance());
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function importModule() {
  return await import("./index.js");
}

describe("api-client typed functions", () => {
  describe("getApi", () => {
    it("creates an axios instance with correlation-id header", async () => {
      const instance = makeInstance();
      mockedCreate.mockReturnValue(instance);
      const { getApi } = await importModule();
      const api = getApi();
      expect(api).toBe(instance);
      expect(mockedCreate).toHaveBeenCalledTimes(1);
      expect(mockedCreate).toHaveBeenCalledWith({
        baseURL: "http://localhost:3000",
        timeout: 10000,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Request-Id": expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
          ),
        },
      });
    });

    it("reuses the same axios instance across calls", async () => {
      const { getApi } = await importModule();
      const first = getApi();
      const second = getApi();
      expect(first).toBe(second);
      expect(mockedCreate).toHaveBeenCalledTimes(1);
    });
  });

  describe("request wrapper", () => {
    async function withInstance() {
      const { request, getApi } = await importModule();
      const api = getApi() as unknown as MockAxiosInstance;
      return { request, api };
    }

    it("calls the underlying axios method with the path and body", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValue({ status: 200, data: { ok: true } });
      const result = await request<{ ok: boolean }>("get", "/projects");
      expect(api.get).toHaveBeenCalledWith("/projects", { body: undefined });
      expect(result).toEqual({ ok: true });
    });

    it("passes config through to the axios call", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValue({ status: 200, data: {} });
      await request("get", "/units", {
        headers: { Authorization: "Bearer token" },
      });
      expect(api.get).toHaveBeenCalledWith("/units", {
        body: undefined,
        headers: { Authorization: "Bearer token" },
      });
    });

    it("throws problem.title for a 400+ response", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValueOnce({
        status: 403,
        data: {
          type: "about:blank",
          title: "Forbidden",
          status: 403,
          code: "E_FORBIDDEN",
        },
      });
      await expect(request("get", "/projects")).rejects.toThrow("Forbidden");
    });

    it("throws a generic message when problem+json has no title", async () => {
      const { request, api } = await withInstance();
      api.get.mockResolvedValueOnce({
        status: 500,
        data: { type: "about:blank", status: 500 },
      });
      await expect(request("get", "/projects")).rejects.toThrow("Request failed with status 500");
    });
  });

  describe("get", () => {
    it("delegates to request with method get", async () => {
      const { get, getApi } = await importModule();
      const api = getApi() as unknown as MockAxiosInstance;
      api.get.mockResolvedValue({ status: 200, data: [{ id: 1 }] });
      const result = await get<{ id: number }[]>("/projects");
      expect(api.get).toHaveBeenCalledWith("/projects", { body: undefined });
      expect(result).toEqual([{ id: 1 }]);
    });
  });

  describe("post", () => {
    it("delegates to request with method post and sends body", async () => {
      const { post, getApi } = await importModule();
      const api = getApi() as unknown as MockAxiosInstance;
      const body = { name: "Project A" };
      api.post.mockResolvedValue({ status: 201, data: { id: 7 } });
      const result = await post("/projects", body);
      expect(api.post).toHaveBeenCalledWith("/projects", { body });
      expect(result).toEqual({ id: 7 });
    });
  });

  describe("put", () => {
    it("delegates to request with method put and sends body", async () => {
      const { put, getApi } = await importModule();
      const api = getApi() as unknown as MockAxiosInstance;
      const body = { name: "Project B" };
      api.put.mockResolvedValue({ status: 200, data: { id: 8 } });
      const result = await put("/projects/8", body);
      expect(api.put).toHaveBeenCalledWith("/projects/8", { body });
      expect(result).toEqual({ id: 8 });
    });
  });

  describe("del", () => {
    it("delegates to request with method delete", async () => {
      const { del, getApi } = await importModule();
      const api = getApi() as unknown as MockAxiosInstance;
      api.delete.mockResolvedValue({ status: 204, data: undefined });
      const result = await del("/projects/8");
      expect(api.delete).toHaveBeenCalledWith("/projects/8", { body: undefined });
      expect(result).toBeUndefined();
    });
  });
});
