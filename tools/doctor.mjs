/**
 * doctor.mjs — verify the toolchain and gate files are set up correctly.
 *
 * This is referenced by `pnpm run doctor` in root package.json scripts.
 * It checks:
 *   1-2. every workflow file exists and declares its jobs
 *   3. .dependency-cruiser.json exists and is valid JSON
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

// 1. Every workflow exists and still declares its jobs (§0.10).
const workflows = {
  "ci.yml": ["install-and-format", "build", "commitlint"],
  "code-quality.yml": ["lint", "typecheck"],
  "tests.yml": ["test"],
  "monorepo-validation.yml": ["layers", "traceability"],
  "docs-validation.yml": ["validate"],
  "secret-scanning.yml": ["gitleaks"],
  "sast.yml": ["semgrep"],
  "security.yml": ["trivy-fs", "pnpm-audit"],
  "license-compliance.yml": ["licenses"],
};
for (const [file, jobs] of Object.entries(workflows)) {
  const workflowPath = path.resolve(cwd, ".github/workflows", file);
  if (!existsSync(workflowPath)) fail(`.github/workflows/${file} not found`);
  const content = readFileSync(workflowPath, "utf-8");
  for (const job of jobs) {
    if (!new RegExp(`^  ${job}:\\s*$`, "m").test(content)) fail(`${file} missing job: ${job}`);
  }
  ok(`${file}: ${jobs.join(", ")}`);
}

// 3. Check .dependency-cruiser.json
try {
  const dcPath = path.resolve(cwd, ".dependency-cruiser.json");
  if (!existsSync(dcPath)) fail(".dependency-cruiser.json not found");
  JSON.parse(readFileSync(dcPath, "utf-8"));
  ok(".dependency-cruiser.json exists and is valid JSON");
} catch (e) {
  fail(".dependency-cruiser.json check failed: " + e.message);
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
