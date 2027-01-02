/**
 * Negative tests for .dependency-cruiser.json: each case plants one forbidden
 * import in a throwaway tree and expects the named rule to fire.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIN = path.join(ROOT, "node_modules/dependency-cruiser/bin/dependency-cruiser.mjs");
const CONFIG = path.join(ROOT, ".dependency-cruiser.json");

function cruise(from, specifier, typeOnly = false) {
  const dir = mkdtempSync(path.join(tmpdir(), "layers-"));
  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  };
  try {
    for (const target of ["db", "src/api", "src/data", "src/business", "src/business/domain"]) {
      write(`services/a/${target}/index.ts`, "export const x = 1;\n");
    }
    write("services/b/src/api/index.ts", "export const x = 1;\n");
    const keyword = typeOnly ? "import type" : "import";
    write(from, `${keyword} * as dep from "${specifier}";\nexport type D = typeof dep;\n`);
    const result = spawnSync(process.execPath, [BIN, "-c", CONFIG, "services"], {
      cwd: dir,
      encoding: "utf8",
    });
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const business = "services/a/src/business/probe.ts";
const domain = "services/a/src/business/domain/probe.ts";
const api = "services/a/src/api/probe.ts";

const cases = [
  ["business-may-not-import-data", business, "../data/index.js"],
  ["business-may-not-import-api", business, "../api/index.js"],
  ["business-may-not-import-db", business, "../../db/index.js"],
  ["db-may-not-import-business", "services/a/db/probe.ts", "../src/business/index.js"],
  ["db-may-not-import-api", "services/a/db/probe.ts", "../src/api/index.js"],
  ["db-may-not-import-data", "services/a/db/probe.ts", "../src/data/index.js"],
  ["api-may-not-import-db", api, "../../db/index.js"],
  ["api-may-not-import-data", api, "../data/index.js"],
  ["data-may-not-import-api", "services/a/src/data/probe.ts", "../api/index.js"],
  ["domain-may-not-import-data", domain, "../../data/index.js"],
  ["domain-may-not-import-api", domain, "../../api/index.js"],
  ["domain-may-not-import-db", domain, "../../../db/index.js"],
  ["domain-may-not-import-use-cases", domain, "../index.js"],
  ["business-may-not-import-framework-or-io", domain, "@nestjs/common"],
  ["business-may-not-import-framework-or-io", business, "drizzle-orm"],
  ["business-may-not-import-node-io", business, "node:fs"],
  ["services-may-not-import-each-other", api, "../../../b/src/api/index.js"],
];

for (const [rule, from, specifier] of cases) {
  test(`${rule}: ${from} -> ${specifier}`, () => {
    const { status, output } = cruise(from, specifier);
    assert.notEqual(status, 0, output);
    assert.ok(output.includes(rule), output);
  });
}

test("type-only imports are enforced too", () => {
  assert.ok(cruise(api, "../data/index.js", true).output.includes("api-may-not-import-data"));
});

test("allowed imports pass", () => {
  for (const [from, specifier] of [
    [api, "../business/index.js"],
    [business, "./domain/index.js"],
    ["services/a/src/data/probe.ts", "../../db/index.js"],
  ]) {
    const { status, output } = cruise(from, specifier);
    assert.equal(status, 0, output);
  }
});
