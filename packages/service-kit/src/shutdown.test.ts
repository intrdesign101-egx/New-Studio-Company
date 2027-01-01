import { describe, expect, it } from "vitest";
import { runShutdown } from "./shutdown.js";

describe("shutdown", () => {
  it("runs tasks in order and reports completed", async () => {
    const order: string[] = [];
    const r = await runShutdown([
      {
        name: "http",
        run: async (): Promise<void> => {
          order.push("http");
        },
      },
      {
        name: "db",
        run: async (): Promise<void> => {
          order.push("db");
        },
      },
    ]);
    expect(order).toEqual(["http", "db"]);
    expect(r.completed).toEqual(["http", "db"]);
    expect(r.failed).toEqual([]);
  });

  it("reports failed tasks", async () => {
    const r = await runShutdown([
      { name: "a", run: async (): Promise<void> => {} },
      {
        name: "b",
        run: async (): Promise<void> => {
          throw new Error("boom");
        },
      },
      { name: "c", run: async (): Promise<void> => {} },
    ]);
    expect(r.completed).toEqual(["a", "c"]);
    expect(r.failed).toEqual(["b"]);
  });

  it("stops on timeout after deadline", async () => {
    const r = await runShutdown(
      [
        { name: "fast", run: async (): Promise<void> => {} },
        { name: "slow", run: async (): Promise<never> => new Promise(() => {}) },
      ],
      { timeoutMs: 10 },
    );
    expect(r.completed).toEqual(["fast"]);
    expect(r.failed).toContain("slow");
  });

  it("records a task that exceeds the timeout as failed", async () => {
    const r = await runShutdown(
      [{ name: "slow", run: (): Promise<never> => new Promise(() => {}) }],
      {
        timeoutMs: 5,
      },
    );
    expect(r.completed).toEqual([]);
    expect(r.failed).toEqual(["slow"]);
  });

  it("calls onShutdown per completed task", async () => {
    const seen: string[] = [];
    await runShutdown([{ name: "x", run: async (): Promise<void> => {} }], {
      onShutdown: (n: string): void => {
        seen.push(n);
      },
    });
    expect(seen).toEqual(["x"]);
  });
});
