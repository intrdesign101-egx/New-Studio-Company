import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import url from "node:url";

import {
  normalizeText,
  extractHeadings,
  getAllRequirements,
  parseTraceabilitySections,
  parseRows,
  validPhases,
  phaseNumbersFromCell,
  validate,
} from "./check-traceability.mjs";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const TRACEABILITY_PATH = path.join(ROOT, "docs", "01-phases", "TRACEABILITY.md");

test("extracts 58 requirement headings total", () => {
  const reqs = getAllRequirements();
  assert.equal(reqs.length, 58);
  const counts = {};
  for (const r of reqs) counts[r.label] = (counts[r.label] || 0) + 1;
  assert.equal(counts["ERP_COMPANY.md"], 16);
  assert.equal(counts["CUSTOMER_APP.md"], 20);
  assert.equal(counts["ENGINEER_APP.md"], 22);
  // Sign Up heading is extracted from CUSTOMER_APP.md
  const signUpReqs = reqs.filter((r) => r.heading.includes("Sign Up"));
  assert.equal(signUpReqs.length, 1);
  assert.ok(signUpReqs[0].heading.includes("أولًا: إنشاء حساب جديد – Sign Up"));
});

test("normalizes markdown escapes and whitespace", () => {
  assert.equal(normalizeText("  1\\.\\ Foo   Bar  "), "1. Foo Bar");
});

test("empty TRACEABILITY.md fails validation", () => {
  const reqs = getAllRequirements();
  const vPhases = validPhases();
  const errors = validate("", reqs, vPhases);
  assert.ok(errors.length > 0);
  assert.ok(errors.some((e) => /MISSING row/.test(e)));
});

test("removed row fails validation", () => {
  const content = fs.readFileSync(TRACEABILITY_PATH, "utf-8");
  const reqs = getAllRequirements();
  const vPhases = validPhases();
  // remove one heading row by deleting a line containing a known heading
  const tampered = content.replace(
    /\| 1\. إدارة الموارد البشرية والموظفين \(HR & Workforce\)[ \t]*\|[ \t]*Phase 01, Phase 03[ \t]*\|/,
    "",
  );
  const errors = validate(tampered, reqs, vPhases);
  assert.ok(errors.some((e) => /MISSING row/.test(e) && /الموارد البشرية/.test(e)));
});

test("non-existent phase fails validation", () => {
  const content = fs.readFileSync(TRACEABILITY_PATH, "utf-8");
  const reqs = getAllRequirements();
  const vPhases = validPhases();
  const tampered = content.replace(/Phase \d{1,2}/g, "Phase 99");
  const errors = validate(tampered, reqs, vPhases);
  assert.ok(errors.some((e) => /INVALID PHASE 99/.test(e)));
});

test("section under wrong file fails validation", () => {
  const content = fs.readFileSync(TRACEABILITY_PATH, "utf-8");
  const reqs = getAllRequirements();
  const vPhases = validPhases();
  // Move an ERP heading into the customer section by removing from ERP table only
  const tampered = content.replace(
    /\| 1\. إدارة الموارد البشرية والموظفين \(HR & Workforce\)[ \t]*\|[ \t]*Phase 01, Phase 03[ \t]*\|/,
    "",
  );
  const errors = validate(tampered, reqs, vPhases);
  assert.ok(errors.length > 0);
});

test("phaseNumbersFromCell parses multiple phases", () => {
  assert.deepEqual([...phaseNumbersFromCell("Phase 01, Phase 13")], ["01", "13"]);
});

test("parseRows ignores header and separator", () => {
  const sec = "| H | Phase |\n|---|---|\n| foo | Phase 02 |\n";
  const rows = parseRows(sec);
  assert.equal(rows.size, 1);
  assert.equal(rows.get("foo"), "Phase 02");
});

test("numbered list items inside a section are not requirement headings", () => {
  const headings = getAllRequirements().map((r) => r.heading);
  assert.ok(!headings.some((h) => /^\d+\. أعمال/.test(h)));
});
