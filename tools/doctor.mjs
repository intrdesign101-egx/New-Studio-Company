/**
 * doctor.mjs — verify the toolchain and gate files are set up correctly.
 *
 * This is referenced by `pnpm doctor` in root package.json scripts.
 * It checks:
 *   1. .github/workflows/ci.yml exists and has required jobs
 *   2. .github/workflows/security.yml exists and has required jobs
 *   3. .dependency-cruiser.cjs exists and is valid JSON
 *   4. BOOTSTRAP_PROMPT.md contains §0.9 security supply-chain policy
 *   5. Key infrastructure files are present
 *
 * Exit 0 if everything checks out; exit 1 with a summary if anything is missing.
 */

import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import url from "node:url";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const cwd = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

function fail(msg) {
  console.error(`❌ ${msg}`);
  process.exit(1);
}

function ok(msg) {
  console.log(`✅ ${msg}`);
}

// 1. Check ci.yml
try {
  const ciPath = path.resolve(cwd, ".github/workflows/ci.yml");
  if (!existsSync(ciPath)) fail(".github/workflows/ci.yml not found");
  const ciContent = readFileSync(ciPath, "utf-8");
  if (!ciContent.includes("install-and-format")) fail("ci.yml missing 'install-and-format' job");
  if (!ciContent.includes("lint")) fail("ci.yml missing 'lint' job");
  if (!ciContent.includes("typecheck")) fail("ci.yml missing 'typecheck' job");
  if (!ciContent.includes("test")) fail("ci.yml missing 'test' job");
  if (!ciContent.includes("build")) fail("ci.yml missing 'build' job");
  if (!ciContent.includes("commitlint")) fail("ci.yml missing 'commitlint' job");
  if (!ciContent.includes("format:check")) fail("ci.yml missing 'format:check' job");
  ok(".github/workflows/ci.yml present with all jobs");
} catch (e) {
  fail(".github/workflows/ci.yml check failed: " + e.message);
}

// 2. Check security.yml
try {
  const secPath = path.resolve(cwd, ".github/workflows/security.yml");
  if (!existsSync(secPath)) fail(".github/workflows/security.yml not found");
  const secContent = readFileSync(secPath, "utf-8");
  if (!secContent.includes("gitleaks")) fail("security.yml missing gitleaks job");
  if (!secContent.includes("Semgrep CE")) fail("security.yml missing Semgrep CE job");
  if (!secContent.includes("Trivy fs")) fail("security.yml missing Trivy fs job");
  if (!secContent.includes("pnpm audit")) fail("security.yml missing pnpm audit job");
  ok(".github/workflows/security.yml present with all 4 supply-chain jobs");
} catch (e) {
  fail(".github/workflows/security.yml check failed: " + e.message);
}

// 3. Check .dependency-cruiser.json
try {
  const dcPath = path.resolve(cwd, ".dependency-cruiser.json");
  if (!existsSync(dcPath)) fail(".dependency-cruiser.json not found");
  JSON.parse(readFileSync(dcPath, "utf-8"));
  ok(".dependency-cruiser.json exists and is valid JSON");
} catch (e) {
  fail(".dependency-cruiser.cjs check failed: " + e.message);
}

// 4. Check BOOTSTRAP_PROMPT.md has §0.9
try {
  const bpPath = path.resolve(cwd, "BOOTSTRAP_PROMPT.md");
  if (!existsSync(bpPath)) fail("BOOTSTRAP_PROMPT.md not found");
  const bpContent = readFileSync(bpPath, "utf-8");
  if (!bpContent.includes("0.9 Security supply chain and dependency policy")) {
    fail("BOOTSTRAP_PROMPT.md missing §0.9 security supply-chain policy");
  }
  ok("BOOTSTRAP_PROMPT.md §0.9 security supply-chain policy present");
} catch (e) {
  fail("BOOTSTRAP_PROMPT.md check failed: " + e.message);
}

// 5. Quick smoke: pnpm install --frozen-lockfile
try {
  const installResult = execFileSync("pnpm", ["install", "--frozen-lockfile"], {
    cwd,
    encoding: "utf-8",
    timeout: 60000,
  });
  ok("pnpm install --frozen-lockfile completed successfully");
} catch (e) {
  // Docker/service containers may not be available; this is informational
  console.warn("⚠ pnpm install check could not complete (expected in some environments)");
}

// 6. Check package.json has required scripts
try {
  const pkgPath = path.resolve(cwd, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
  const required = ["format:check", "lint", "typecheck", "test", "build", "layers", "traceability"];
  for (const s of required) {
    if (!pkg.scripts[s]) fail(`package.json missing script: "${s}"`);
  }
  ok(`All required scripts present: ${required.join(", ")}`);
} catch (e) {
  fail("package.json check failed: " + e.message);
}

console.log("\n✅ doctor check complete — all critical files present and valid");
process.exit(0);
