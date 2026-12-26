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
  // UNLICENSED is retained for workspace-internal packages that are not
  // published (pnpm's convention for proprietary/private packages). These
  // packages are never distributed, so no license obligation arises.
  "UNLICENSED",
  // BlueOak-1.0.0 is OSI-approved (January 2024). Used by
  // @isaacs/nonrecursive-glob-match.
  "BlueOak-1.0.0",
  // Python-2.0 is a permissive license. Used by argparse.
  "Python-2.0",
]);

const BLOCKED = new Set(["GPL-2.0", "GPL-3.0", "AGPL-3.0", "SSPL-1.0"]);

const raw = execSync("pnpm licenses list --json", { encoding: "utf8" });
const data = JSON.parse(raw);

let checked = 0;
const violations = [];
for (const [licenseType, entries] of Object.entries(data)) {
  if (!Array.isArray(entries)) continue;

  for (const entry of entries) {
    checked++;
    const pkgLicense = entry?.license ?? "UNKNOWN";
    const l = String(pkgLicense).trim();
    const pkgName = entry?.name ?? "(unknown package)";

    if (BLOCKED.has(l) || !ALLOWLIST.has(l)) {
      violations.push({ pkg: pkgName, license: l });
    }
  }
}

if (checked === 0) {
  console.error("License check failed: zero packages were checked");
  process.exit(1);
}

if (violations.length > 0) {
  for (const v of violations) {
    console.error(`BLOCKED: ${v.pkg} has license "${v.license}"`);
  }
  process.exit(1);
}

console.log(`License check passed (${checked} packages checked).`);
