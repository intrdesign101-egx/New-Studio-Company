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

// pnpm licenses list --json groups by license type:
// { "MIT": [{license: "MIT", ...}, ...], "Apache-2.0": [{license: "Apache-2.0", ...}, ...] }
for (const [licenseType, entries] of Object.entries(data)) {
  if (typeof entries !== "array") continue;

  for (const entry of entries) {
    const pkgLicense = entry?.license ?? "UNKNOWN";
    const l = String(pkgLicense).trim();

    if (BLOCKED.has(l) || !ALLOWLIST.has(l)) {
      console.error(`BLOCKED: package has license "${l}" (type: ${licenseType})`);
      process.exit(1);
    }
  }
}

console.log("License check passed.");
