/**
 * check-traceability.mjs
 *
 * Validates that every requirement heading from the three converted Word files
 * (docs/00-requirements/ERP_COMPANY.md, CUSTOMER_APP.md, ENGINEER_APP.md) is
 * mapped, in its own file's table, in docs/01-phases/TRACEABILITY.md, with a
 * valid phase number (00-15) that has an existing PHASE file.
 *
 * Exits with code 1 (failure) if any requirement heading is missing/misplaced/
 * invalid; exits with code 0 (success) otherwise.
 */

import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const REQ_DIR = path.join(ROOT, "docs", "00-requirements");
const PHASES_DIR = path.join(ROOT, "docs", "01-phases");
const TRACEABILITY_PATH = path.join(PHASES_DIR, "TRACEABILITY.md");

const FILES = [
  { key: "erp", label: "ERP_COMPANY.md", path: path.join(REQ_DIR, "ERP_COMPANY.md") },
  { key: "customer", label: "CUSTOMER_APP.md", path: path.join(REQ_DIR, "CUSTOMER_APP.md") },
  { key: "engineer", label: "ENGINEER_APP.md", path: path.join(REQ_DIR, "ENGINEER_APP.md") },
];

const ORDINALS = ["أولاً", "أولًا", "ثانيًا", "ثالثًا", "رابعًا", "خامسًا", "سادسًا", "سابعًا"];

export function normalizeText(s) {
  return String(s).replace(/\\(.)/g, "$1").replace(/\s+/g, " ").trim();
}

export function extractHeadings(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const headings = [];
  const seen = new Set();
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    // Section headings are bold in the converted files; bare numbered lines are
    // list items inside a section (same rule as check-docs.mjs).
    if (!line.includes("**")) continue;
    // Unescape markdown escapes first, then strip all bold markers (possibly multiple **...** groups)
    let text = normalizeText(line);
    text = text.replace(/\*\*/g, "").trim();
    text = normalizeText(text);
    // Numbered section: "N. Title" (possibly after unescape)
    const numbered = text.match(/^(\d+)\.\s+(.+)$/);
    if (numbered) {
      const key = `${numbered[1]}. ${numbered[2].trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        headings.push(key);
      }
      continue;
    }
    // Ordinal Arabic heading: "أولاً: Title" or "أولًا: Title" (tanwin order variants)
    const ordinalRe = new RegExp(`^(${ORDINALS.join("|")})[:：]\\s*(.+)$`);
    const ordinal = text.match(ordinalRe);
    if (ordinal) {
      const key = `${ordinal[1]}: ${ordinal[2].trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        headings.push(key);
      }
      continue;
    }
    // Bold-only ordinal lines that include the ordinal but maybe different spacing
    for (const o of ORDINALS) {
      if (text.startsWith(o) && !seen.has(text)) {
        // already captured above if colon present; skip duplicate handling
      }
    }
  }
  return headings;
}

export function getAllRequirements() {
  const out = [];
  for (const f of FILES) {
    for (const h of extractHeadings(f.path)) {
      out.push({ file: f.key, label: f.label, heading: h });
    }
  }
  return out;
}

export function parseTraceabilitySections(content) {
  const sections = { erp: "", customer: "", engineer: "" };
  const lines = content.split("\n");
  let current = null;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      const t = line.toLowerCase();
      if (t.includes("erp")) current = "erp";
      else if (t.includes("customer")) current = "customer";
      else if (t.includes("engineer")) current = "engineer";
      else current = null;
      continue;
    }
    if (current && sections[current] !== undefined) {
      sections[current] += line + "\n";
    }
  }
  return sections;
}

export function parseRows(sectionText) {
  const rows = new Map();
  for (const line of sectionText.split("\n")) {
    const m = line.match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|?\s*$/);
    if (!m) continue;
    if (/^-{3,}/.test(m[1].trim()) || /Requirement Heading/i.test(m[1])) continue;
    // Header row of a table: its phase column is literally "Phase"
    if (/^Phase$/i.test(m[2].trim())) continue;
    const heading = normalizeText(m[1]);
    const phaseCell = m[2].trim();
    rows.set(heading, phaseCell);
  }
  return rows;
}

export function validPhases() {
  const set = new Set();
  for (let i = 0; i <= 15; i++) {
    const num = String(i).padStart(2, "0");
    const exists = fs.readdirSync(PHASES_DIR).some((f) => f.startsWith(`PHASE-${num}`));
    if (exists) set.add(num);
  }
  return set;
}

export function phaseNumbersFromCell(cell) {
  const nums = new Set();
  const re = /Phase\s*(\d{1,2})/gi;
  let m;
  while ((m = re.exec(cell)) !== null) {
    nums.add(String(m[1]).padStart(2, "0"));
  }
  return nums;
}

export function validate(content, requirements, vPhases) {
  const sections = parseTraceabilitySections(content);
  const errors = [];
  const fileKeyToSection = { erp: "erp", customer: "customer", engineer: "engineer" };
  for (const req of requirements) {
    const sec = sections[fileKeyToSection[req.file]];
    const rows = parseRows(sec);
    if (!rows.has(req.heading)) {
      errors.push(`MISSING row for [${req.label}] ${req.heading}`);
      continue;
    }
    const cell = rows.get(req.heading);
    const phases = phaseNumbersFromCell(cell);
    if (phases.size === 0) {
      errors.push(`NO PHASE for [${req.label}] ${req.heading}: "${cell}"`);
      continue;
    }
    for (const p of phases) {
      if (!vPhases.has(p)) {
        errors.push(`INVALID PHASE ${p} for [${req.label}] ${req.heading}`);
      }
    }
  }
  return errors;
}

async function main() {
  console.log("Checking traceability mapping...\n");

  const requirements = getAllRequirements();
  // Per-file counts
  const counts = {};
  for (const r of requirements) counts[r.label] = (counts[r.label] || 0) + 1;
  console.log("Extracted sections per file:");
  for (const f of FILES) {
    const hs = extractHeadings(f.path);
    console.log(`  ${f.label}: ${hs.length}`);
  }
  console.log(`  TOTAL: ${requirements.length}\n`);
  console.log("Extracted section list:");
  for (const r of requirements) {
    console.log(`  [${r.label}] ${r.heading}`);
  }
  console.log("");

  const content = fs.readFileSync(TRACEABILITY_PATH, "utf-8");
  const vPhases = validPhases();
  const errors = validate(content, requirements, vPhases);

  if (errors.length > 0) {
    console.log(`\n❌ ${errors.length} traceability error(s):`);
    for (const e of errors) console.log(`  - ${e}`);
    process.exit(1);
  } else {
    console.log(`\n✅ All ${requirements.length} requirements are mapped in TRACEABILITY.md`);
    process.exit(0);
  }
}

// Only run main when invoked directly
if (import.meta.url === url.pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
}
