import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const ALLOWLIST = new Set([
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

export const BLOCKED = new Set(["GPL-2.0", "GPL-3.0", "AGPL-3.0", "SSPL-1.0"]);

export function checkLicenses(data) {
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
    throw new Error("License check failed: zero packages were checked");
  }

  if (violations.length > 0) {
    const err = new Error(
      violations.map((v) => `BLOCKED: ${v.pkg} has license "${v.license}"`).join("\n"),
    );
    err.violations = violations;
    throw err;
  }

  return checked;
}

export function main() {
  const raw = execSync("pnpm licenses list --json", { encoding: "utf8" });
  const data = JSON.parse(raw);
  const checked = checkLicenses(data);
  console.log(`License check passed (${checked} packages checked).`);
}

// Run when executed directly.
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
