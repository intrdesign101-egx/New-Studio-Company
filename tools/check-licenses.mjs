import { execSync } from "node:child_process";

const ALLOWLIST = new Set([
  "MIT",
  "ISC",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "0BSD",
  "CC0-1.0",
  "Unlicense",
  "UNLICENSED",
]);

const BLOCKED = new Set(["GPL-2.0", "GPL-3.0", "AGPL-3.0", "SSPL-1.0"]);

const raw = execSync("pnpm licenses list --json", { encoding: "utf8" });
const data = JSON.parse(raw);

let failed = false;
for (const [pkg, info] of Object.entries(data)) {
  const license = info?.license ?? info?.licenses ?? "UNKNOWN";
  const l = String(license);
  if (BLOCKED.has(l) || !ALLOWLIST.has(l)) {
    console.error(`BLOCKED: ${pkg} has license "${l}"`);
    failed = true;
  }
}

if (failed) process.exit(1);
console.log("License check passed.");
