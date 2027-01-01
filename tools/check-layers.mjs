#!/usr/bin/env node
/**
 * dependency-cruiser rules: enforce the five-layer architecture (§2.1 / ADR-0017).
 *
 * Cross-platform: resolves the depcruise binary from the hoisted node_modules
 * (works on Windows and Linux; no npx, no hardcoded .pnpm path).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const configPath = process.argv[2] ?? resolve(process.cwd(), ".dependency-cruiser.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));

console.log(`Loaded dependency-cruiser configuration from ${configPath}.`);

// Resolve the depcruise binary from the workspace root. require.resolve fails
// because dependency-cruiser's package.json "exports" does not expose
// ./bin/dependency-cruiser.mjs, so fall back to explicit candidates that work
// on both Windows and Linux.
const candidates = [
  resolve(process.cwd(), "node_modules", "dependency-cruiser", "bin", "dependency-cruiser.mjs"),
  resolve(
    process.cwd(),
    "node_modules",
    ".pnpm",
    "dependency-cruiser@18.9.1",
    "node_modules",
    "dependency-cruiser",
    "bin",
    "dependency-cruiser.mjs",
  ),
];
let depcruiseBin = candidates.find((c) => existsSync(c));
if (!depcruiseBin) {
  console.error("dependency-cruiser binary not found.");
  process.exit(1);
}

const result = spawnSync("node", [depcruiseBin, "-c", configPath, "."], {
  cwd: process.cwd(),
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});

if (result.stdout) console.log(result.stdout);
if (result.stderr) console.error(result.stderr);

if (result.error) {
  console.error("Failed to run dependency-cruiser:", result.error.message);
  process.exit(1);
}
if (result.status !== 0) {
  console.error("Dependency cruise validation FAILED.");
  process.exit(result.status ?? 1);
}
console.log("Dependency cruise validation passed.");
process.exit(0);
