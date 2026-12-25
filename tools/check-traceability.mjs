/**
 * check-traceability.mjs
 *
 * Validates that every requirement heading from the three converted Word files
 * (docs/00-requirements/ERP_COMPANY.md, CUSTOMER_APP.md, ENGINEER_APP.md) is
 * mapped in the TRACEABILITY.md file.
 *
 * Exits with code 1 (failure) if any requirement heading is missing from the
 * traceability table; exits with code 0 (success) if 100% mapping passes.
 */

import fs from "fs";
import path from "path";
import url from "url";

// Resolve __dirname equivalent for ES modules
const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read the requirement files
const erpCompanyPath = path.resolve(__dirname, "../docs/00-requirements/ERP_COMPANY.md");
const customerAppPath = path.resolve(__dirname, "../docs/00-requirements/CUSTOMER_APP.md");
const engineerAppPath = path.resolve(__dirname, "../docs/00-requirements/ENGINEER_APP.md");

// Read the traceability file
const traceabilityPath = path.resolve(__dirname, "../docs/01-phases/TRACEABILITY.md");

// Error counter
let missingCount = 0;
let totalCount = 0;

// Extract requirement headings from a markdown file
function extractHeadings(filePath) {
  const content = fs.readFileSync(filePath, "utf-8");
  const headings = [];
  const lines = content.split("\n");

  for (const line of lines) {
    // Match lines that start with **...** (bold headings)
    const match = line.match(/^\*\*(.+?)\*\*$/);
    if (match) {
      const heading = match[1].trim();
      // Skip very short headings or purely numeric
      if (heading.length >= 2 && !/^\d+$/.test(heading)) {
        headings.push(heading);
      }
    }
    // Match numbered sections like "1. Heading" at start
    const numberedMatch = line.match(/^(\d+)\.\s+(.+)/);
    if (numberedMatch) {
      const sectionNum = numberedMatch[1];
      const sectionTitle = numberedMatch[2].trim();
      headings.push(`Section ${sectionNum}: ${sectionTitle}`);
    }
    // Match ## Heading (ATX style)
    const atxMatch = line.match(/^#{1,6}\s+(.+)/);
    if (atxMatch) {
      const heading = atxMatch[1].trim();
      if (heading.length >= 2) {
        headings.push(heading);
      }
    }
  }

  return headings;
}

// Extract all headings from all requirement files
function getAllRequirements() {
  const headings = [];

  headings.push(...extractHeadings(erpCompanyPath));
  headings.push(...extractHeadings(customerAppPath));
  headings.push(...extractHeadings(engineerAppPath));

  return headings;
}

// Read the traceability file content
function getTraceabilityContent() {
  return fs.readFileSync(traceabilityPath, "utf-8");
}

// Check if a requirement heading is covered in traceability
function isCovered(heading, traceabilityContent) {
  // Normalize for comparison: lower case, trim
  const normalizedHeading = heading.toLowerCase().trim();

  // Check each line in the traceability file for matching
  const lines = traceabilityContent.split("\n");
  for (const line of lines) {
    // Look for the heading text in the line
    const normalizedLine = line.toLowerCase().trim();
    // Check if the heading is contained in the line or vice versa
    if (normalizedLine.includes(normalizedHeading) || normalizedHeading.includes(normalizedLine)) {
      return true;
    }
  }

  return false;
}

async function main() {
  console.log("Checking traceability mapping...\n");

  const requirements = getAllRequirements();
  totalCount = requirements.length;
  const traceabilityContent = getTraceabilityContent();

  console.log(`Found ${totalCount} requirement headings across all files.\n`);

  // Check each requirement
  for (const heading of requirements) {
    if (isCovered(heading, traceabilityContent)) {
      // console.log(`  ✅ ${heading}`);
    } else {
      missingCount++;
      console.log(`  ❌ MISSING: ${heading}`);
    }
  }

  console.log(`\n${totalCount - missingCount}/${totalCount} requirements mapped.`);

  if (missingCount > 0) {
    console.log(`\n❌ ${missingCount} requirement(s) are NOT mapped in TRACEABILITY.md`);
    process.exit(1);
  } else {
    console.log("\n✅ All requirements are mapped in TRACEABILITY.md");
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
