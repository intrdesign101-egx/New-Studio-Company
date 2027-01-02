import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { include: ["src/framework/__tests__/plain12.test.ts"] },
});
