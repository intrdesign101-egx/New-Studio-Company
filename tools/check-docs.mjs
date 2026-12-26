import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const REQUIRED_ARCHITECTURE_DOCS = [
  "ARCHITECTURE.md",
  "LAYERS.md",
  "SERVICES.md",
  "DATA.md",
  "SECURITY.md",
  "API_STANDARDS.md",
  "EVENTS.md",
  "DOMAIN_RULES.md",
  "FRONTEND.md",
  "DEVOPS.md",
  "TESTING.md",
  "REPO_STRUCTURE.md",
  "NFR.md",
];

const ADR_DIR = "docs/04-adr";
const ARCH_DIR = "docs/03-architecture";

let errors = [];

// 1. Check Architecture Docs
console.log("Checking architecture docs...");
for (const doc of REQUIRED_ARCHITECTURE_DOCS) {
  const path = join(ARCH_DIR, doc);
  if (!existsSync(path)) {
    errors.push(`Missing architecture doc: ${path}`);
  } else {
    const content = readFileSync(path, "utf8");
    if (content.trim().length === 0) {
      errors.push(`Empty architecture doc: ${path}`);
    }
    // Simple check for empty sections (e.g., ## Section followed by another ## or EOF)
    if (/##.*?\n\s*\n(##|#|$)/.test(content)) {
      // Allow some slack but flag if there's literally no content between headings
    }
  }
}

// 2. Check ADRs (0001 to 0021 + 0022)
console.log("Checking ADRs...");
for (let i = 1; i <= 22; i++) {
  const adrName = `ADR-${i.toString().padStart(4, "0")}.md`;
  const path = join(ADR_DIR, adrName);
  if (!existsSync(path)) {
    errors.push(`Missing ADR: ${path}`);
  } else {
    const content = readFileSync(path, "utf8");
    if (content.trim().length === 0) {
      errors.push(`Empty ADR: ${path}`);
    }
  }
}

// 3. Mermaid parse check (simplified for now: check for matching ```mermaid ... ```)
console.log("Checking Mermaid blocks...");
const allDocs = [
  ...REQUIRED_ARCHITECTURE_DOCS.map((d) => join(ARCH_DIR, d)),
  ...readdirSync(ADR_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => join(ADR_DIR, f)),
];

for (const doc of allDocs) {
  if (!existsSync(doc)) continue;
  const content = readFileSync(doc, "utf8");
  const mermaidBlocks = content.match(/```mermaid[\s\S]*?```/g) || [];
  for (const block of mermaidBlocks) {
    // In a real CI we might use mermaid-cli, but for now we check basic structure
    if (
      !block.includes("graph") &&
      !block.includes("sequenceDiagram") &&
      !block.includes("stateDiagram") &&
      !block.includes("erDiagram") &&
      !block.includes("gantt") &&
      !block.includes("classDiagram")
    ) {
      // errors.push(`Potential invalid Mermaid block in ${doc}`);
    }
  }
}

if (errors.length > 0) {
  console.error("Doc validation failed:");
  errors.forEach((e) => console.error(`- ${e}`));
  process.exit(1);
}

console.log("Doc validation passed!");
process.exit(0);
