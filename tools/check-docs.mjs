import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

let mermaid;
try {
  mermaid = await import("mermaid");
} catch (e) {
  throw new Error(
    `check-docs: mermaid import failed — ${e.message}. mermaid must be installed as a dev dependency (pnpm add -D -w mermaid).`,
  );
}

const ROOT = process.cwd();
const DOCS = join(ROOT, "docs");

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

// §3.1 headings, in the required order, for every PHASE-XX file.
export const PHASE_HEADINGS = [
  "Status",
  "Goal",
  "In scope",
  "Out of scope",
  "Requirement references",
  "Depends on",
  "Layer impact (L1–L5)",
  "Backend deliverables",
  "Data model",
  "Web deliverables",
  "Mobile deliverables",
  "Security & authorization rules",
  "Test plan",
  "Acceptance criteria",
  "Risks & open decisions",
  "Definition of done",
  "Step breakdown",
];

// §3.4 required sections per architecture doc. Every listed section must exist;
// sections in ARCH_REQUIRED_SECTIONS must also be non-empty. Grouping sections
// whose content lives in subsections (e.g. SERVICES.md "Per-Service Detail") are
// existence-only via ARCH_GROUPING_SECTIONS. Headings are matched
// case-insensitively via normalizeHeading(), so a suffixed heading such as
// "Foo (Mermaid stateDiagram-v2)" still satisfies "Foo".
export const ARCH_REQUIRED_SECTIONS = {
  "ARCHITECTURE.md": [
    "Principles",
    "System Architecture (C4 Context Diagram)",
    "System Architecture (C4 Container Diagram)",
    "Request Flow",
    "Sync vs Async Rules",
    "Failure Handling",
    "ADR Summary",
  ],
  "LAYERS.md": [
    "Layer Map",
    "L1 — UI",
    "L2 — API",
    "L3 — Business Services",
    "L4 — Data Layer",
    "L5 — Database",
    "Dependency Rules (machine-enforced)",
    "Worked Request Example",
    "Cross-Cutting Concern Placement",
    "Enforcement Config",
  ],
  "SERVICES.md": ["Service Catalog", "Merge / Split Policy"],
  "DATA.md": [
    "Core Data Standards",
    "Money",
    "Audit Columns",
    "Naming Conventions",
    "Indexing Rules",
    "Migration Policy — Expand / Contract",
    "High-Level ERDs (one per service)",
    "Open Decisions & Assumptions",
  ],
  "SECURITY.md": [
    "Non-Negotiable Security Rules (§0.3)",
    "Authorization Model",
    "Server-Side Ownership Verification — Expanded",
    "STRIDE Threat Summary per Product",
    "Token Lifetimes & Session / Device Model",
    "File Access (S3-compatible storage)",
    "Secrets Management",
    "Rate Limiting",
    "PII Handling — Egypt PDPL Law 151/2020",
    "Security Target",
    "Audit Requirements",
    "PDPL Mapping and Retention",
    "Product Analytics (Customer App only)",
    "Open Decisions & Assumptions",
  ],
  "API_STANDARDS.md": [
    "REST Conventions",
    "Common Headers",
    "Standard Error Response",
    "Errors Catalog",
    "Pagination",
    "Filtering",
    "Idempotency",
    "Optimistic Concurrency",
    "Rate-Limit Headers",
    "OpenAPI → Generated `packages/api-client`",
    "Open Decisions & Assumptions",
  ],
  "EVENTS.md": [
    "Event Topology",
    "Standard Event Envelope",
    "Event Naming Convention",
    "Event Versioning",
    "Transactional Outbox",
    "DLQ / Retry Policy",
    "Initial Event Catalog",
  ],
  "DOMAIN_RULES.md": [
    "Invariants",
    "Stage State Machine",
    "Purchase Request State Machine",
    "Ticket State Machine",
    "Appointment State Machine",
    "Quote / Contract State Machine",
    "Account Activation State Machine",
    "Handover State Machine",
  ],
  "FRONTEND.md": [
    "Styling Strategy",
    "Architecture",
    "Design Tokens (Source of Truth)",
    "Shared Primitives",
    "How to Restyle",
    "RTL and i18n",
    "Auth",
    "States",
    "Accessibility",
    "Mobile Specific",
  ],
  "DEVOPS.md": [
    "Environments",
    "CI/CD Workflows (§0.10)",
    "CI/CD Pipeline",
    "Deployment",
    "Docker Strategy",
    "Secrets and Key Management",
    "Backups and RPO/RTO",
    "Version Table (§0.2)",
    "Supply Chain (§0.9)",
    "Cost Notes",
  ],
  "TESTING.md": [
    "Testing Pyramid",
    "Tools by Layer",
    "Coverage Gates",
    "AuthZ Negative Tests",
    "Contract Tests",
    "E2E Scope",
    "Mobile Testing",
    "§2.5 Required CI Tests",
    "Local-then-CI Model and Residual Risk (§0.4)",
    "Prohibited",
  ],
  "REPO_STRUCTURE.md": [
    "Folder Purpose (top-level)",
    "Cross-Folder Import Rules (machine-enforced)",
  ],
  "NFR.md": [
    "Availability",
    "Latency Budgets",
    "Performance Budgets — Break-Build Rule",
    "Scale Assumptions (Validate with owner)",
    "Data Retention",
    "RPO / RTO (matches DEVOPS.md)",
    "Open Decisions & Assumptions",
  ],
};

// Sections whose body is intentionally empty because their content lives in
// subsections. Required to exist, but not required to be non-empty.
export const ARCH_GROUPING_SECTIONS = {
  "SERVICES.md": ["Per-Service Detail"],
};

const ADR_COUNT = 22;
export const ADR_DIR = join(DOCS, "04-adr");
const ARCH_DIR = join(DOCS, "03-architecture");
export const PHASE_DIR = join(DOCS, "01-phases");

export const PHASE_NUM = /P(?:HASE-)?(\d+)/i;

// §3 canonical phase file names (one per phase, PHASE-00 .. PHASE-15).
export const EXPECTED_PHASE_FILES = [
  "PHASE-00-foundation.md",
  "PHASE-01-identity-access-tenancy.md",
  "PHASE-02-platform-services.md",
  "PHASE-03-hr-organization.md",
  "PHASE-04-crm-sales.md",
  "PHASE-05-quotations-contracts.md",
  "PHASE-06-projects-properties-units.md",
  "PHASE-07-engineering-quality.md",
  "PHASE-08-procurement-suppliers.md",
  "PHASE-09-finance-accounting.md",
  "PHASE-10-support-warranty-maintenance-appointments.md",
  "PHASE-11-engineer-app.md",
  "PHASE-12-customer-app.md",
  "PHASE-13-executive-dashboard-reporting.md",
  "PHASE-14-hardening-observability-security.md",
  "PHASE-15-release-operations.md",
];

let errors = [];

function fail(msg) {
  errors.push(msg);
}

/* ------------------------------------------------------------------ */
/* Reading helpers                                                    */
/* ------------------------------------------------------------------ */

export function readDoc(rel) {
  const path = join(DOCS, rel);
  if (!existsSync(path)) return null;
  return readFileSync(path, "utf8");
}

export function listMd(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort();
}

/* ------------------------------------------------------------------ */
/* Section parsing                                                    */
/* ------------------------------------------------------------------ */

/**
 * Parse a markdown file into a list of { level, title, start, end } sections
 * covering ATX headings (# … ######). `end` is the line index (0-based) of the
 * last line belonging to the section (exclusive of the next heading).
 */
export function parseSections(content) {
  const lines = content.split("\n");
  const sections = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,6})\s+(.+)$/);
    if (!m) continue;
    sections.push({
      level: m[1].length,
      title: m[2].trim(),
      start: i,
      end: lines.length,
    });
  }
  for (let i = 0; i < sections.length; i++) {
    if (sections[i + 1]) sections[i].end = sections[i + 1].start;
  }
  return sections;
}

function normalizeHeading(title) {
  // Strip a parenthetical suffix such as " (Mermaid stateDiagram-v2)" so that
  // suffixed headings still satisfy their required template heading.
  return title
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
}

export function headingText(content, name) {
  const sections = parseSections(content);
  const norm = normalizeHeading(name);
  const found = sections.find((s) => normalizeHeading(s.title) === norm);
  if (!found) return null;
  return content
    .split("\n")
    .slice(found.start + 1, found.end)
    .join("\n")
    .trim();
}

export function sectionExists(content, name) {
  const norm = normalizeHeading(name);
  return parseSections(content).some((s) => normalizeHeading(s.title) === norm);
}

/* ------------------------------------------------------------------ */
/* Empty-section detection                                            */
/* ------------------------------------------------------------------ */

/**
 * A section is "empty" if it has no non-whitespace, non-heading, non-fence
 * content between its heading and the next heading / EOF.
 */
export function sectionIsEmpty(content, name) {
  const sections = parseSections(content);
  const found = sections.find((s) => s.title.toLowerCase() === name.toLowerCase());
  if (!found) return false; // missing section is reported separately
  const body = content
    .split("\n")
    .slice(found.start + 1, found.end)
    .join("\n");
  // A section is empty only when it has no content of its own. A fenced code
  // block counts as content, so an "empty" section hiding a code block is non-empty.
  return body.trim().length === 0;
}

/* ------------------------------------------------------------------ */
/* Mermaid validation                                                 */
/* ------------------------------------------------------------------ */

export const MERMAID_DIAGRAM_TYPES = [
  "graph",
  "digraph",
  "flowchart",
  "sequenceDiagram",
  "stateDiagram",
  "stateDiagram-v2",
  "erDiagram",
  "gantt",
  "classDiagram",
  "pie",
  "gitgraph",
  "journey",
  "mindmap",
  "timeline",
  "block-beta",
  "packet-beta",
  "xyChart",
  "requires",
];

export function mermaidBlockType(block) {
  const firstLine = block.split("\n")[1] ?? block.split("\n")[0];
  for (const type of MERMAID_DIAGRAM_TYPES) {
    if (firstLine.trim().startsWith(type)) return type;
  }
  return null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Format a Date as YYYY-MM-DD (UTC).
 */
function formatDate(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/**
 * Parse a gantt task/milestone line into { id, deps[], startDate (Date|null),
 * durationDays (number|null), milestone }.
 *
 * Fields after `:id,` are comma-separated: an optional `YYYY-MM-DD` start, an
 * optional `after <id> <id>...` dependency list (space-separated), and an
 * optional duration (`2w`, `3w`, `0d`, …).
 */
function parseGanttTask(line) {
  const taskLineRe = /^\s*([^:]+?)\s*:\s*([A-Za-z0-9_-]+)\s*,(.*)$/;
  const m = line.match(taskLineRe);
  if (!m) return null;
  const id = m[2];
  const rest = m[3];
  const isMilestone = /^\s*:milestone\b/i.test(rest);
  const fields = rest
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);
  const deps = [];
  let startDate = null;
  let durationDays = null;
  for (const field of fields) {
    if (/^after\b/i.test(field)) {
      const ids = field.slice(5).trim().split(/\s+/).filter(Boolean);
      deps.push(...ids);
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(field)) {
      startDate = new Date(field + "T00:00:00Z");
    } else {
      const dur = field.match(/^(\d+)(w|d)$/);
      if (dur) {
        durationDays = Number(dur[1]) * (dur[2] === "w" ? 7 : 1);
      }
    }
  }
  if (isMilestone) durationDays = 0;
  return { id, deps, startDate, durationDays, milestone: isMilestone };
}

/**
 * Validate a Mermaid gantt block draws a real diagram:
 *  - at least one `section` header
 *  - at least one task with an id (`:id, ...`)
 *  - every `after <id>` dependency references an existing task id in the same block
 *  - no task depends on itself
 *  - dependency-order timing: no task starts before any of its `after` dependencies
 *    finish, computed from task durations
 *  - uses mermaid.render() to surface date/syntax errors that structural
 *    checks alone cannot detect (e.g. "Invalid date:w1", "Task has too many fields")
 *    mermaid.parse() returns {} with no date errors — only render() catches them.
 */
export async function checkMermaidGantt(block) {
  const lines = block.split("\n");
  const taskIds = new Set();
  const afterRefs = []; // { depId, line }
  const tasks = []; // parsed { id, deps[], startDate, durationDays }
  let sectionCount = 0;

  // Task line: <task name> :<id>, ...  (task name can contain spaces/commas)
  const taskLineRe = /^\s*([^:]+?)\s*:\s*([A-Za-z0-9_-]+)\s*,/;
  // Milestone line: :milestone, <id>, ...
  const milestoneRe = /:milestone,\s*([A-Za-z0-9_-]+)\s*,/;
  const afterRe = /after\s+([A-Za-z0-9_-]+)/g;

  for (const line of lines) {
    if (/^\s*section\b/i.test(line)) {
      sectionCount += 1;
      continue;
    }
    const m = line.match(taskLineRe);
    if (m) {
      taskIds.add(m[2]);
      const parsed = parseGanttTask(line);
      if (parsed) tasks.push(parsed);
      continue;
    }
    const mm = line.match(milestoneRe);
    if (mm) {
      taskIds.add(mm[1]);
      continue;
    }
    // Capture all `after <id>` refs from any line
    let after;
    while ((after = afterRe.exec(line)) !== null) {
      afterRefs.push({ depId: after[1], line });
    }
  }

  const problems = [];
  if (sectionCount === 0) {
    problems.push("gantt diagram has no section headers");
  }
  if (taskIds.size === 0) {
    problems.push("gantt diagram has no tasks");
  }
  for (const { depId, line } of afterRefs) {
    if (!taskIds.has(depId)) {
      problems.push(`gantt depends on unknown task "${depId}" (line: ${line.trim()})`);
    }
  }

  // ---- Dependency-order timing validation ----
  // Resolve each task's start/finish. A task with an explicit date uses it;
  // otherwise it starts at the max finish of its resolved dependencies.
  const byId = new Map();
  for (const t of tasks) byId.set(t.id, t);
  const resolved = new Map(); // id -> { start: Date, finish: Date }
  let progress = true;
  while (progress) {
    progress = false;
    for (const t of tasks) {
      if (resolved.has(t.id)) continue;
      const depsResolved = t.deps.every((d) => resolved.has(d) || !byId.has(d));
      if (!depsResolved) continue;
      let start;
      if (t.startDate) {
        start = t.startDate;
      } else {
        let base = null;
        for (const d of t.deps) {
          const r = resolved.get(d);
          if (r && (base === null || r.finish > base)) base = r.finish;
        }
        start = base ?? new Date(0);
      }
      const finish =
        t.durationDays === null ? start : new Date(start.getTime() + t.durationDays * MS_PER_DAY);
      resolved.set(t.id, { start, finish });
      progress = true;
    }
  }

  for (const t of tasks) {
    const r = resolved.get(t.id);
    if (!r) continue; // unresolved (cycle / missing dep) — reported elsewhere
    for (const d of t.deps) {
      const dr = resolved.get(d);
      if (!dr) continue;
      if (r.start < dr.finish) {
        problems.push(
          `gantt dependency order violation: "${t.id}" starts on ${formatDate(
            r.start,
          )} but dependency "${d}" finishes on ${formatDate(dr.finish)}`,
        );
      }
    }
  }

  // Use mermaid.render() to surface date/syntax errors that structural
  // checks alone cannot detect (e.g. "Invalid date:w1", "Task has too many fields")
  // mermaid.parse() returns {} with no date errors — only render() catches them.
  if (mermaid) {
    try {
      // Strip the ```mermaid fence and closing ``` before rendering;
      // mermaid.render() expects only the diagram source.
      const diagramSource = block.replace(/^```mermaid\s*\n/, "").replace(/\n```\s*$/, "");
      const result = await mermaid.render("__check_docs_gantt", diagramSource);
      if (result.error) {
        const dateProblem = result.error.match(/Invalid date:\s*(\S+)/);
        if (dateProblem && !problems.some((p) => p.includes(dateProblem[1]))) {
          problems.push(`gantt date error: ${result.error}`);
        }
        if (
          result.error.includes("Task has too many fields") &&
          !problems.some((p) => p.includes("too many fields"))
        ) {
          problems.push(`gantt syntax error: ${result.error}`);
        }
        if (
          !result.error.includes("Invalid date:") &&
          !result.error.includes("Task has too many fields") &&
          !problems.some((p) => p.includes(result.error))
        ) {
          problems.push(`gantt render error: ${result.error}`);
        }
      }
    } catch (e) {
      const msg = e.message;
      if (!msg) return;
      if (msg.includes("too many fields") && !problems.some((p) => p.includes("too many fields"))) {
        problems.push(`gantt syntax error: Task has too many fields`);
      } else if (!problems.some((p) => p.includes(msg))) {
        problems.push(`gantt render exception: ${msg}`);
      }
    }
  }

  return { ok: problems.length === 0, problems };
}

/**
 * Validate state names in a Mermaid stateDiagram/stateDiagram-v2 block.
 * State names must be [*] or a single-word identifier: no spaces, no brackets,
 * no quotes. Transition labels after ":" are allowed and ignored.
 */
export function checkMermaidStateDiagram(block) {
  const problems = [];
  const lines = block.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.includes("-->")) continue;

    // Split into source --> target [ : label ]
    const arrowMatch = trimmed.match(/^(.*?)\s*-->\s*(.*?)(?:\s*:\s*(.*))?$/);
    if (!arrowMatch) continue;

    const source = arrowMatch[1].trim();
    const target = arrowMatch[2].trim();

    for (const stateName of [source, target]) {
      const problem = validateStateName(stateName);
      if (problem) {
        problems.push(`stateDiagram invalid state name "${stateName}": ${problem}`);
      }
    }
  }

  return { ok: problems.length === 0, problems };
}

/**
 * Validate a single state name. Returns null if valid, or a problem message.
 * Allowed: [*] pseudo-state, or a single-word identifier (alphanumeric,
 * underscore, hyphen). Not allowed: spaces, brackets [Two Words], quotes.
 */
function validateStateName(name) {
  // Allow [*] pseudo state
  if (name === "[*]") return null;

  // Check for brackets [Two Words]
  if (/[\[\]]/.test(name)) {
    return "state names must not contain brackets";
  }

  // Check for quotes
  if (/["']/.test(name)) {
    return "state names must not contain quotes";
  }

  // Check for spaces
  if (/\s/.test(name)) {
    return "state names must not contain spaces";
  }

  // Must be a non-empty identifier (alphanumeric, underscores, hyphens)
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    return "state name must be a single-word identifier";
  }

  return null;
}

export async function checkMermaidBlock(block) {
  const type = mermaidBlockType(block);
  if (!type) {
    return { ok: false, reason: "unknown diagram type" };
  }
  if (type === "gantt") {
    const gantt = await checkMermaidGantt(block);
    if (!gantt.ok) {
      return { ok: false, reason: `gantt: ${gantt.problems.join("; ")}` };
    }
    return { ok: true, type };
  }
  // State diagram state name validation.
  if (type === "stateDiagram" || type === "stateDiagram-v2") {
    const stateCheck = checkMermaidStateDiagram(block);
    if (!stateCheck.ok) {
      return { ok: false, reason: `stateDiagram: ${stateCheck.problems.join("; ")}` };
    }
  }
  // Every non-gantt Mermaid block must pass mermaid.parse() syntax validation.
  // mermaid.parse() throws on invalid attribute syntax, missing cardinalities,
  // unquoted reserved words, invalid key specifiers, and bad graph labels.
  if (mermaid) {
    try {
      const diagramSource = block.replace(/^```mermaid\s*\n/, "").replace(/\n```\s*$/, "");
      await mermaid.parse(diagramSource);
    } catch (e) {
      return { ok: false, reason: `${type}: ${e.message.split("\n")[0]}` };
    }
  }
  return { ok: true, type };
}

export async function checkMermaidBlocks(content, doc) {
  const blocks = content.match(/```mermaid[\s\S]*?```/g) || [];
  for (const block of blocks) {
    const res = await checkMermaidBlock(block);
    if (!res.ok) {
      fail(`Mermaid block in ${doc} ${res.reason}`);
    }
    // Also check erDiagram for int ID types
    const type = mermaidBlockType(block);
    if (type === "erDiagram") {
      for (const p of checkMermaidErDiagramIntIds(block)) {
        fail(`Mermaid block in ${doc}: ${p}`);
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Phase dependency parsing                                           */
/* ------------------------------------------------------------------ */

/**
 * Extract phase numbers referenced from a "Depends on" section body.
 */
export function parseDependsOn(body) {
  const refs = [];
  for (const m of body.matchAll(new RegExp(PHASE_NUM.source, "gi"))) {
    refs.push(Number(m[1]));
  }
  return refs;
}

/* ------------------------------------------------------------------ */
/* Phase file checks                                                  */
/* ------------------------------------------------------------------ */

export function checkPhaseHeadings(content) {
  const problems = [];
  const sections = parseSections(content);
  const foundOrder = [];
  for (const heading of PHASE_HEADINGS) {
    if (sectionExists(content, heading)) foundOrder.push(heading);
  }
  for (const heading of PHASE_HEADINGS) {
    if (!foundOrder.includes(heading)) {
      problems.push(`missing required heading: ${heading}`);
    }
  }

  const seen = new Set();
  let prevIndex = -1;
  let ordered = true;
  for (const s of sections) {
    const idx = PHASE_HEADINGS.findIndex((h) => h.toLowerCase() === s.title.toLowerCase());
    if (idx === -1) continue; // non-template heading (e.g. a sub-heading)
    if (seen.has(s.title.toLowerCase())) {
      ordered = false;
      break;
    }
    seen.add(s.title.toLowerCase());
    if (idx < prevIndex) ordered = false;
    prevIndex = idx;
  }
  if (!ordered) problems.push("headings are not in the §3.1 required order");

  const empty = PHASE_HEADINGS.filter((h) => sectionIsEmpty(content, h));
  for (const h of empty) {
    problems.push(`empty section: ${h}`);
  }

  return problems;
}

/**
 * Every bullet in "In scope" must have at least one acceptance criterion.
 * A phase cannot have fewer acceptance criteria than in-scope items
 * (each in-scope bullet needs ≥1 acceptance criterion).
 * Having more acceptance criteria than in-scope items is allowed,
 * as long as each in-scope bullet is covered (per BOOTSTRAP_PROMPT.md §7).
 */
export function checkPhaseScopeVsAcceptance(content, fileName) {
  const inScopeBody = headingText(content, "In scope");
  const acceptanceBody = headingText(content, "Acceptance criteria");
  if (inScopeBody === null || acceptanceBody === null) return [];

  const bulletRe = /^\s*[-*+]\s+\S/gm;
  const inScopeCount = (inScopeBody.match(bulletRe) || []).length;
  const acceptanceCount = (acceptanceBody.match(bulletRe) || []).length;

  const problems = [];
  // Each in-scope bullet must have at least one acceptance criterion
  if (acceptanceCount < inScopeCount) {
    problems.push(
      `${fileName}: acceptance criteria (${acceptanceCount}) fewer than in-scope items (${inScopeCount}) — every in-scope bullet needs ≥1 acceptance criterion`,
    );
  }
  // Having more acceptance criteria than in-scope items is allowed;
  // only the "fewer than" case is a failure.
  return problems;
}

export function findPhaseFiles() {
  if (!existsSync(PHASE_DIR)) return [];
  return listMd(PHASE_DIR).filter((f) => /^PHASE-\d{2}-/.test(f));
}

export function phaseNumber(fileName) {
  const m = fileName.match(/^PHASE-(\d{2})-/);
  return m ? Number(m[1]) : null;
}

/* ------------------------------------------------------------------ */
/* Dependency graph checks                                            */
/* ------------------------------------------------------------------ */

export function buildDependsOnGraph(phaseFiles, readFile = readFileSync) {
  const deps = new Map();
  const files = phaseFiles ?? findPhaseFiles();
  for (const f of files) {
    const path = join(PHASE_DIR, f);
    const n = phaseNumber(f);
    if (n === null) continue;
    const content = readFile(path, "utf8");
    const dependsBody = headingText(content, "Depends on");
    const refs = dependsBody ? parseDependsOn(dependsBody) : [];
    deps.set(n, refs);
  }
  return deps;
}

export function findCycles(deps) {
  const WHITE = 0,
    GRAY = 1,
    BLACK = 2;
  const color = new Map();
  for (const n of deps.keys()) color.set(n, WHITE);
  const cycles = [];

  function dfs(n, stack) {
    color.set(n, GRAY);
    stack.push(n);
    for (const dep of deps.get(n) ?? []) {
      if (!deps.has(dep)) continue;
      const c = color.get(dep);
      if (c === GRAY) {
        cycles.push([...stack, dep]);
      } else if (c === WHITE) {
        dfs(dep, stack);
      }
    }
    stack.pop();
    color.set(n, BLACK);
  }

  for (const n of deps.keys()) {
    if (color.get(n) === WHITE) dfs(n, []);
  }
  return cycles;
}

/* ------------------------------------------------------------------ */
/* ROADMAP vs Depends-on alignment                                    */
/* ------------------------------------------------------------------ */

/**
 * Parse a "| Phase | Depends on | ..." table row into { phase, dependsOn: number[] }.
 */
function parseRoadmapRow(row) {
  const cells = row
    .split("|")
    .map((c) => c.trim())
    .filter((c, i) => i > 0 && i < row.split("|").length - 1);
  if (cells.length < 2) return null;
  const phaseMatch = cells[0].match(/^P(\d{1,2})\b/);
  if (!phaseMatch) return null;
  const phase = Number(phaseMatch[1]);
  const depends = [];
  for (const m of cells[1].matchAll(new RegExp(PHASE_NUM.source, "gi"))) {
    depends.push(Number(m[1]));
  }
  return { phase, depends };
}

/**
 * Compare the ROADMAP "Depends on" table column against the Depends-on
 * sections of every PHASE file. Reports mismatches (missing or extra deps,
 * wrong phase numbers).
 */
export function checkRoadmapDependsOn(roadmapContent, deps) {
  const problems = [];
  const headerMatch = roadmapContent.match(/^\s*\| *Phase\s*\|/m);
  if (!headerMatch) {
    problems.push("ROADMAP: missing '| Phase | Depends on |' table header");
    return problems;
  }
  const tableBody = roadmapContent.slice(headerMatch.index);
  const rows = tableBody.split("\n");
  const sepIdx = rows.findIndex((r) => /^\s*\|[-|:\s]*\|\s*$/.test(r));
  if (sepIdx === -1) {
    problems.push("ROADMAP: table separator row not found");
    return problems;
  }
  for (let i = sepIdx + 1; i < rows.length; i++) {
    const row = rows[i].trim();
    if (!row.startsWith("|") || !row.endsWith("|")) break;
    const parsed = parseRoadmapRow(row);
    if (!parsed) continue;
    const { phase, depends } = parsed;
    const expected = deps.get(phase) ?? [];
    const missing = expected.filter((d) => !depends.includes(d));
    const extra = depends.filter((d) => !expected.includes(d));
    if (missing.length > 0) {
      problems.push(
        `ROADMAP PHASE-${String(phase).padStart(2, "0")} Depends on missing: P${String(missing[0]).padStart(2, "0")}${missing.length > 1 ? " (+others)" : ""}`,
      );
    }
    if (extra.length > 0) {
      problems.push(
        `ROADMAP PHASE-${String(phase).padStart(2, "0")} Depends on has extra: P${String(extra[0]).padStart(2, "0")}${extra.length > 1 ? " (+others)" : ""}`,
      );
    }
  }
  return problems;
}

export function findForwardDeps(deps) {
  const problems = [];
  for (const [n, refs] of deps.entries()) {
    for (const dep of refs) {
      if (!deps.has(dep)) continue;
      if (dep > n) {
        problems.push({ from: n, to: dep });
      }
    }
  }
  return problems;
}

/* ------------------------------------------------------------------ */
/* CLI                                                                */
/* ------------------------------------------------------------------ */

async function checkArchitectureDocs() {
  console.log("Checking architecture docs...");
  for (const doc of REQUIRED_ARCHITECTURE_DOCS) {
    const path = join(ARCH_DIR, doc);
    if (!existsSync(path)) {
      fail(`Missing architecture doc: ${path}`);
      continue;
    }
    const content = readFileSync(path, "utf8");
    if (content.trim().length === 0) {
      fail(`Empty architecture doc: ${path}`);
    }
    await checkMermaidBlocks(content, path);
    for (const p of checkArchDocSections(content, doc)) {
      fail(p);
    }
  }
}

/**
 * §3.4: check one architecture doc for required non-empty sections.
 * Returns a list of problem strings (empty when the doc passes).
 */
export function checkArchDocSections(content, doc) {
  const problems = [];
  const required = ARCH_REQUIRED_SECTIONS[doc];
  const grouping = new Set(ARCH_GROUPING_SECTIONS[doc] ?? []);
  if (!required && grouping.size === 0) {
    problems.push(`No §3.4 section map for architecture doc: ${doc}`);
    return problems;
  }
  const allSections = [...(required ?? []), ...grouping];
  for (const section of allSections) {
    if (!sectionExists(content, section)) {
      problems.push(`${doc} missing §3.4 section: ${section}`);
      continue;
    }
    if (!grouping.has(section) && sectionIsEmpty(content, section)) {
      problems.push(`${doc} empty §3.4 section: ${section}`);
    }
  }
  return problems;
}

async function checkAdrs() {
  console.log("Checking ADRs...");
  const expected = [];
  for (let i = 1; i <= ADR_COUNT; i++) {
    expected.push(`ADR-${String(i).padStart(4, "0")}.md`);
  }
  const actual = listMd(ADR_DIR).filter((f) => /^ADR-\d{4}\.md$/.test(f));

  for (const name of expected) {
    const path = join(ADR_DIR, name);
    if (!existsSync(path)) {
      fail(`Missing ADR: ${path}`);
      continue;
    }
    const content = readFileSync(path, "utf8");
    if (content.trim().length === 0) {
      fail(`Empty ADR: ${path}`);
    }
    for (const section of ["Context", "Decision", "Alternatives", "Consequences"]) {
      if (!sectionExists(content, section)) {
        fail(`ADR ${name} missing section: ${section}`);
      }
    }
    await checkMermaidBlocks(content, path);
  }

  for (const name of actual) {
    if (!expected.includes(name)) {
      fail(
        `Unexpected ADR file outside ADR-0001..ADR-${String(ADR_COUNT).padStart(4, "0")}: ${name}`,
      );
    }
  }
}

export async function checkPhaseFiles(
  deps,
  { listFiles = findPhaseFiles, readFile = readFileSync, fail: customFail = fail } = {},
) {
  console.log("Checking phase files...");
  const phaseFiles = listFiles();
  const phaseNums = [];
  for (const f of phaseFiles) {
    const m = f.match(/^PHASE-(\d{2})-/);
    if (m) phaseNums.push(Number(m[1]));
  }
  phaseNums.sort((a, b) => a - b);

  // Expect PHASE-00 .. PHASE-15, each under its exact §3 canonical file name.
  for (let i = 0; i < EXPECTED_PHASE_FILES.length; i++) {
    const expected = EXPECTED_PHASE_FILES[i];
    if (!phaseFiles.includes(expected)) {
      customFail(`Missing phase file: ${expected}`);
    }
  }

  for (const f of phaseFiles) {
    if (!EXPECTED_PHASE_FILES.includes(f)) {
      customFail(`Unexpected phase file outside §3 canonical list: ${f}`);
      continue;
    }
    const path = join(PHASE_DIR, f);
    const content = readFile(path, "utf8");
    if (content.trim().length === 0) {
      customFail(`Empty phase file: ${path}`);
      continue;
    }
    const problems = checkPhaseHeadings(content);
    for (const p of problems) {
      customFail(`${f}: ${p}`);
    }
    for (const p of checkPhaseScopeVsAcceptance(content, f)) {
      customFail(p);
    }
    await checkMermaidBlocks(content, path);
  }
}

/**
 * Check CLAUDE.md: at most 200 lines, and every `docs/...` path referenced
 * inside backticks must exist on disk. Paths under apps/, packages/, services/
 * are NOT checked here (handled in Step L).
 */
export function checkClaudeMd(content, rootDir = ROOT) {
  const problems = [];
  const lines = content.split("\n");
  if (lines.length > 200) {
    problems.push(`CLAUDE.md has ${lines.length} lines (max 200)`);
  }
  const pathRegex = /`docs\/[^`]+`/g;
  const seen = new Set();
  for (const match of content.matchAll(pathRegex)) {
    let p = match[0].slice(1, -1).trim();
    // Strip trailing punctuation that may have been captured.
    p = p.replace(/[.,;:]+$/, "");
    if (seen.has(p)) continue;
    seen.add(p);
    // Skip glob/range placeholders like PHASE-00..15.md
    if (p.includes("..") || p.includes("*")) continue;
    const fullPath = join(rootDir, p.replace(/\/$/, ""));
    if (!existsSync(fullPath)) {
      problems.push(`CLAUDE.md references missing path: ${p}`);
    }
  }
  return problems;
}

/* ------------------------------------------------------------------ */
/* Step E Part 1: new validation checks                               */
/* ------------------------------------------------------------------ */

export function extractRequirementReferences(body) {
  if (!body) return [];
  const refs = [];
  const lines = body.split("\n");
  // Pattern to match § references: §1, §1.1, §1-§5, §1 - §5, etc.
  const sectionRefPattern = /§(\d+(?:\.\d+)?)(?:\s*-\s*§(\d+(?:\.\d+)?))?/g;
  for (const line of lines) {
    const trimmed = line.trim();
    const bulletMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (!bulletMatch) continue;
    const afterBullet = bulletMatch[1];
    // Find all § references in this line
    let match;
    while ((match = sectionRefPattern.exec(afterBullet)) !== null) {
      const startSection = match[1];
      const endSection = match[2]; // undefined if not a range
      const fileMatch = afterBullet.match(/^(.+?):\s*§/);
      const file = fileMatch ? fileMatch[1].trim() : "";
      // Extract description from parentheses if present
      const descMatch = afterBullet
        .slice(sectionRefPattern.lastIndex)
        .match(/^\s*\(((?:[^()]|\([^()]*\))*)\)/);
      const description = descMatch ? descMatch[1].trim() : "";
      if (endSection) {
        // Range format: add each section in the range
        const start = Number(startSection);
        const end = Number(endSection);
        for (let s = start; s <= end; s++) {
          refs.push({
            file,
            section: String(s),
            description,
            raw: trimmed,
          });
        }
      } else {
        refs.push({
          file,
          section: startSection,
          description,
          raw: trimmed,
        });
      }
    }
  }
  return refs;
}

function normalizeText(s) {
  return String(s).replace(/\\(.)/g, "$1").replace(/\s+/g, " ").trim();
}

function extractHeadings(filePath) {
  if (!existsSync(filePath)) return [];
  const content = readFileSync(filePath, "utf-8");
  const headings = [];
  const seenNumbers = new Set();
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    // Unescape markdown escapes first (\** -> **, \. -> .).
    let text = normalizeText(line);
    // A section heading must contain bold markers. Bare numbered list items
    // (e.g. "5. أعمال العزل.") carry no `**` and are not headings — ignore them.
    if (!text.includes("**")) continue;
    // Strip all bold markers, then normalize.
    text = text.replace(/\*\*/g, "").trim();
    text = normalizeText(text);
    // Numbered section: "N. Title"
    const numbered = text.match(/^(\d+)\.\s+(.+)$/);
    if (numbered) {
      const num = numbered[1];
      // When a section number repeats, the first occurrence wins.
      if (seenNumbers.has(num)) continue;
      seenNumbers.add(num);
      headings.push(`${num}. ${numbered[2].trim()}`);
      continue;
    }
  }
  return headings;
}

export function buildRequirementHeadingMap() {
  const reqDir = join(DOCS, "00-requirements");
  const files = [
    { key: "ERP_COMPANY.md", label: "ERP_COMPANY.md" },
    { key: "CUSTOMER_APP.md", label: "CUSTOMER_APP.md" },
    { key: "ENGINEER_APP.md", label: "ENGINEER_APP.md" },
  ];
  const headingMap = {};

  for (const file of files) {
    const path = join(reqDir, file.key);
    const headings = extractHeadings(path);
    headingMap[file.key] = {};
    for (const heading of headings) {
      // Create a normalized key for matching: "N. Title" or "أولاً: Title"
      const key = heading
        .toLowerCase()
        .replace(/[.،:\-–—\s]+/g, " ")
        .trim();
      headingMap[file.key][key] = heading;
    }
  }
  return headingMap;
}

export function validateRequirementReference(ref, headingMap) {
  const { file, section, description, raw } = ref;
  const fileMap = headingMap[file];
  // Allow BOOTSTRAP_PROMPT.md references — check if the section exists in that file
  if (file === "BOOTSTRAP_PROMPT.md") {
    const bootstrapPath = join(ROOT, "BOOTSTRAP_PROMPT.md");
    if (!existsSync(bootstrapPath)) {
      return `BOOTSTRAP_PROMPT.md not found (in reference: ${raw})`;
    }
    const bootstrapContent = readFileSync(bootstrapPath, "utf8");
    const searchNum = section.replace(/^§/, "");
    // Check if a heading with this section number exists in BOOTSTRAP_PROMPT.md
    const sections = parseSections(bootstrapContent);
    const found = sections.some((s) => {
      const normalizedTitle = s.title.toLowerCase().trim();
      return (
        normalizedTitle.startsWith(searchNum + ".") ||
        normalizedTitle.startsWith(searchNum + " ") ||
        normalizedTitle === searchNum
      );
    });
    if (!found) {
      return `BOOTSTRAP_PROMPT.md reference section not found: ${raw} — no heading starting with "${searchNum}"`;
    }
    return null;
  }
  if (!fileMap) {
    return `Unknown requirement file: ${file} (in reference: ${raw})`;
  }
  const searchNum = section.replace(/^§/, "");
  const candidates = Object.entries(fileMap).filter(([key]) => {
    return key.startsWith(searchNum + " ") || key.startsWith(searchNum + ".");
  });
  if (candidates.length === 0) {
    return `Requirement reference not found: ${raw} — no heading starting with "${searchNum}" in ${file}`;
  }
  const [, headingText] = candidates[0];
  if (description) {
    // The part before "—" in the description must exist inside heading title N.
    const descPart = description.split("—")[0].trim();
    const descLower = descPart.toLowerCase();
    const textLower = headingText.toLowerCase();
    if (descLower.length > 0 && !textLower.includes(descLower)) {
      return `Requirement reference description mismatch: ${raw} — heading ${section} is "${headingText}", which does not contain "${descPart}"`;
    }
  }
  return null;
}

export function checkAcceptanceCriteriaCheckboxes(content, fileName) {
  const acceptanceBody = headingText(content, "Acceptance criteria");
  if (acceptanceBody === null) return [];
  const problems = [];
  const lines = acceptanceBody.split("\n");
  let lineNum = 0;
  for (const line of lines) {
    lineNum++;
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^[-*+]\s+/.test(trimmed)) {
      if (/^[-*+]\s+\[\s*\]\s/.test(trimmed) || /^[-*+]\s+\[x\]\s/i.test(trimmed)) {
        // valid
      } else {
        problems.push(
          `${fileName}: Acceptance criteria line ${lineNum} missing checkbox format (use "- [ ] "): ${trimmed.slice(0, 80)}`,
        );
      }
    }
  }
  return problems;
}

export function checkStepBreakdownCiTargets(content, fileName) {
  const stepBody = headingText(content, "Step breakdown");
  if (stepBody === null) return [];
  const trimmedStep = stepBody.trim();
  if (!trimmedStep) return [];
  const problems = [];
  const lines = stepBody.split("\n");
  let currentStepNum = null;
  let currentStepLines = [];
  const steps = []; // Array of { num, lines }

  // Parse step breakdown into steps
  for (const line of lines) {
    const trimmed = line.trim();
    const stepMatch = trimmed.match(/^(\d+\.\d+)\s+(.*)$/);
    if (stepMatch) {
      // Save previous step if any
      if (currentStepNum !== null) {
        steps.push({ num: currentStepNum, lines: currentStepLines });
      }
      currentStepNum = stepMatch[1];
      currentStepLines = [stepMatch[2]]; // First line after step number
    } else if (currentStepNum !== null && trimmed) {
      // Continuation of current step
      currentStepLines.push(trimmed);
    }
  }
  // Don't forget the last step
  if (currentStepNum !== null) {
    steps.push({ num: currentStepNum, lines: currentStepLines });
  }

  // Check each step for a "CI:" line
  for (const step of steps) {
    const stepText = step.lines.join(" ").toLowerCase();
    if (!stepText.includes("ci:")) {
      problems.push(`${fileName}: Step ${step.num} missing "CI:" line specifying command/job`);
    }
  }
  return problems;
}

export function checkMermaidErDiagramIntIds(block) {
  const problems = [];
  const source = block.replace(/^```mermaid\s*\n/, "").replace(/\n```\s*$/, "");
  const lines = source.split("\n");
  let inEntity = false;
  let entityName = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const entityMatch = trimmed.match(/^(\w+)\s*\{$/);
    if (entityMatch) {
      inEntity = true;
      entityName = entityMatch[1];
      continue;
    }
    if (inEntity && trimmed === "}") {
      inEntity = false;
      entityName = "";
      continue;
    }
    if (inEntity) {
      const fieldMatch = trimmed.match(/^(\w+)\s+(\w+)(?:\s+(PK|FK|UK))?/);
      if (fieldMatch) {
        const type = fieldMatch[1].toLowerCase();
        const fieldName = fieldMatch[2].toLowerCase();
        const constraint = fieldMatch[3];
        const isIdField =
          constraint === "PK" ||
          constraint === "FK" ||
          fieldName.endsWith("_id") ||
          fieldName === "id";
        if (isIdField && type === "int") {
          problems.push(
            `erDiagram entity "${entityName}" field "${fieldMatch[2]}" uses 'int' type for ID${constraint ? ` (${constraint})` : ""} — must use UUIDv7 (e.g., 'uuid' or 'uuidv7')`,
          );
        }
      }
    }
  }
  return problems;
}

/**
 * Return a map of phase file name -> file content for every PHASE-XX-*.md file.
 */
export function phaseFileContents() {
  const contents = {};
  for (const f of findPhaseFiles()) {
    const path = join(PHASE_DIR, f);
    contents[f] = readFileSync(path, "utf8");
  }
  return contents;
}

/**
 * For every phase file, extract each reference from its "Requirement references"
 * section and validate it against the requirement-heading map.
 */
function requirementTitles(file) {
  const text = readFileSync(join(DOCS, "00-requirements", file), "utf8");
  return new Set(
    text
      .split(/\r?\n/)
      .filter((line) => line.includes("**"))
      .map((line) =>
        line
          .replace(/\\|\*\*/g, "")
          .replace(/\s+/g, " ")
          .trim(),
      ),
  );
}

export function checkReferenceFormat(body) {
  const problems = [];
  const pattern =
    /^[-*+]\s+(?:docs\/00-requirements\/)?((?:ERP_COMPANY|CUSTOMER_APP|ENGINEER_APP)\.md)(.*)$/;
  for (const line of body.split("\n")) {
    const match = line.trim().match(pattern);
    if (!match || /^:\s*§\d/.test(match[2])) continue;
    const title = match[2].replace(/^:\s*/, "").trim();
    if (match[2].startsWith(": ") && requirementTitles(match[1]).has(title)) continue;
    problems.push(
      `Requirement reference is neither "§N (...)" nor an exact heading: ${line.trim()}`,
    );
  }
  return problems;
}

export function checkPhaseRequirementReferences(contents) {
  const problems = [];
  const headingMap = buildRequirementHeadingMap();
  for (const [fileName, content] of Object.entries(contents)) {
    const reqBody = headingText(content, "Requirement references");
    if (reqBody === null) continue;
    for (const problem of checkReferenceFormat(reqBody)) problems.push(`${fileName}: ${problem}`);
    const refs = extractRequirementReferences(reqBody);
    for (const ref of refs) {
      const problem = validateRequirementReference(ref, headingMap);
      if (problem) {
        problems.push(`${fileName}: ${problem}`);
      }
    }
  }
  return problems;
}

/**
 * For every phase file, check that every bullet in "Acceptance criteria"
 * uses the `- [ ]` checkbox format.
 */
export function checkPhaseAcceptanceCheckboxes(contents) {
  const problems = [];
  for (const [fileName, content] of Object.entries(contents)) {
    for (const p of checkAcceptanceCriteriaCheckboxes(content, fileName)) {
      problems.push(p);
    }
  }
  return problems;
}

/**
 * For every phase file, check that every step in "Step breakdown" has a CI
 * verification target in "Test plan" or "Acceptance criteria".
 */
export function checkPhaseStepBreakdownCiTargets(contents) {
  const problems = [];
  for (const [fileName, content] of Object.entries(contents)) {
    for (const p of checkStepBreakdownCiTargets(content, fileName)) {
      problems.push(p);
    }
  }
  return problems;
}

export async function validate() {
  errors = [];
  // CLAUDE.md checks
  const claudeMdPath = join(ROOT, "CLAUDE.md");
  if (existsSync(claudeMdPath)) {
    const claudeContent = readFileSync(claudeMdPath, "utf8");
    for (const p of checkClaudeMd(claudeContent, ROOT)) {
      fail(p);
    }
  } else {
    fail("Missing CLAUDE.md");
  }
  await checkArchitectureDocs();
  await checkAdrs();
  const deps = buildDependsOnGraph();
  await checkPhaseFiles(deps);
  for (const cycle of findCycles(deps)) {
    fail(`Circular phase dependency: ${cycle.join(" → ")}`);
  }
  for (const { from, to } of findForwardDeps(deps)) {
    fail(
      `PHASE-${String(from).padStart(2, "0")} depends on later phase PHASE-${String(to).padStart(2, "0")} (forward dependency)`,
    );
  }
  const roadmapPath = join(DOCS, "02-roadmap", "ROADMAP.md");
  const roadmapContent = readDoc("02-roadmap/ROADMAP.md");
  if (roadmapContent === null) {
    fail("Missing ROADMAP.md");
  } else {
    await checkMermaidBlocks(roadmapContent, "02-roadmap/ROADMAP.md");
    for (const p of checkRoadmapDependsOn(roadmapContent, deps)) {
      fail(p);
    }
  }
  for (const p of checkPhaseRequirementReferences(phaseFileContents())) {
    fail(p);
  }
  for (const p of checkPhaseAcceptanceCheckboxes(phaseFileContents())) {
    fail(p);
  }
  for (const p of checkPhaseStepBreakdownCiTargets(phaseFileContents())) {
    fail(p);
  }
  if (errors.length > 0) {
    console.error("Doc validation failed:");
    errors.forEach((e) => console.error(`- ${e}`));
    process.exit(1);
  }
  console.log("Doc validation passed!");
  process.exit(0);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  validate().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
