#!/usr/bin/env node
/**
 * Phase gate (§10): blocks Edit/Write on docs/05-status/NEXT_ACTION.md unless:
 *   1. the tree has no uncommitted changes outside docs/05-status/,
 *   2. HEAD is pushed to its upstream,
 *   3. every GitHub Actions run for HEAD is green (or skipped),
 *   4. there is at least one successful ci.yml run for HEAD.
 *
 * Invoked by a PreToolUse hook registered in .claude/settings.json. When the
 * gate cannot verify itself it fails closed (exit 2) rather than allowing
 * writes to NEXT_ACTION.md.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const block = (reason) => {
  process.stderr.write(`GATE BLOCKED: ${reason}\n`);
  process.exit(2);
};

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const file = String(input.tool_input?.file_path ?? "").replaceAll("\\", "/");
  if (!file.endsWith("docs/05-status/NEXT_ACTION.md")) process.exit(0);

  const cwd = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const run = (cmd, args) => execFileSync(cmd, args, { cwd, encoding: "utf8" }).trimEnd();

  const dirty = run("git", ["status", "--porcelain", "-uall"])
    .split("\n")
    .filter((line) => line && !line.slice(3).startsWith("docs/05-status/"));
  if (dirty.length > 0) block(`uncommitted changes:\n${dirty.join("\n")}`);

  const head = run("git", ["rev-parse", "HEAD"]);
  if (head !== run("git", ["rev-parse", "@{u}"])) block("HEAD is not pushed.");

  const list = (extra) =>
    JSON.parse(
      run("gh", [
        "run",
        "list",
        "--commit",
        head,
        "--limit",
        "100",
        "--json",
        "name,status,conclusion",
        ...extra,
      ]),
    );

  const bad = list([]).filter(
    (r) => r.status !== "completed" || !["success", "skipped"].includes(r.conclusion),
  );
  if (bad.length > 0) {
    block(bad.map((r) => `${r.name}: ${r.status}/${r.conclusion || "pending"}`).join(", "));
  }
  if (!list(["--workflow", "ci.yml"]).some((r) => r.conclusion === "success")) {
    block(`no successful ci.yml run for ${head}.`);
  }
} catch (error) {
  block(`gate could not verify: ${error.message}`);
}
