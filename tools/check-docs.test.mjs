import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  readDoc,
  parseSections,
  headingText,
  sectionExists,
  sectionIsEmpty,
  MERMAID_DIAGRAM_TYPES,
  mermaidBlockType,
  checkMermaidBlock,
  checkMermaidGantt,
  checkMermaidStateDiagram,
  checkPhaseScopeVsAcceptance,
  PHASE_NUM,
  parseDependsOn,
  checkPhaseHeadings,
  findPhaseFiles,
  phaseNumber,
  buildDependsOnGraph,
  findCycles,
  findForwardDeps,
  checkRoadmapDependsOn,
  checkArchDocSections,
  checkClaudeMd,
  // New Step E Part 1 exports
  extractRequirementReferences,
  buildRequirementHeadingMap,
  validateRequirementReference,
  checkAcceptanceCriteriaCheckboxes,
  checkStepBreakdownCiTargets,
  checkMermaidErDiagramIntIds,
  // Phase file name validation
  EXPECTED_PHASE_FILES,
  checkPhaseFiles,
} from "./check-docs.mjs";
import { readFileSync } from "node:fs";
import { join as pathJoin } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";

const ROOT = process.cwd();
const PHASE_DIR = pathJoin(ROOT, "docs", "01-phases");

function readPhase(num) {
  const files = findPhaseFiles();
  const f = files.find((file) => phaseNumber(file) === num);
  assert.ok(f, `PHASE-${String(num).padStart(2, "0")} file found`);
  return readFileSync(pathJoin(PHASE_DIR, f), "utf8");
}

function backendDeliverables(num) {
  return headingText(readPhase(num), "Backend deliverables");
}

function dependsOnBody(num) {
  return headingText(readPhase(num), "Depends on");
}

function statusBody(num) {
  return headingText(readPhase(num), "Status");
}

describe("check-docs section parsing", () => {
  it("parseSections returns ATX heading sections with level/title/start/end", () => {
    const content = "# Title\n\nbody\n\n## Sub\n\nsub body\n";
    const sections = parseSections(content);
    assert.equal(sections.length, 2);
    assert.equal(sections[0].level, 1);
    assert.equal(sections[0].title, "Title");
    assert.equal(sections[1].level, 2);
    assert.equal(sections[1].title, "Sub");
  });

  it("headingText returns body between heading and next heading", () => {
    const content = "# Status\n\nPLANNED\n\n## Goal\n\ndo something\n";
    assert.equal(headingText(content, "Status"), "PLANNED");
    assert.equal(headingText(content, "Goal"), "do something");
    assert.equal(headingText(content, "Missing"), null);
  });

  it("sectionExists reports presence of a heading", () => {
    const content = "# Status\n\nPLANNED\n";
    assert.equal(sectionExists(content, "Status"), true);
    assert.equal(sectionExists(content, "Goal"), false);
  });

  it("sectionIsEmpty reports empty sections and false for missing ones", () => {
    const content = "# Status\n\nPLANNED\n\n## Empty\n\n\n## Filled\n\ncontent\n";
    assert.equal(sectionIsEmpty(content, "Status"), false);
    assert.equal(sectionIsEmpty(content, "Empty"), true);
    assert.equal(sectionIsEmpty(content, "Filled"), false);
    assert.equal(sectionIsEmpty(content, "Missing"), false);
  });

  it("sectionIsEmpty treats a fenced block as non-empty content", () => {
    const content = "# Empty\n\n```\ncode\n```\n";
    assert.equal(sectionIsEmpty(content, "Empty"), false);
  });
});

describe("check-docs mermaid validation", () => {
  it("MERMAID_DIAGRAM_TYPES contains the supported diagram types", () => {
    assert.ok(MERMAID_DIAGRAM_TYPES.includes("flowchart"));
    assert.ok(MERMAID_DIAGRAM_TYPES.includes("sequenceDiagram"));
    assert.ok(MERMAID_DIAGRAM_TYPES.includes("stateDiagram-v2"));
    assert.ok(MERMAID_DIAGRAM_TYPES.includes("erDiagram"));
    assert.ok(MERMAID_DIAGRAM_TYPES.includes("gantt"));
  });

  it("mermaidBlockType identifies the diagram type from a fenced block", () => {
    const block = "```mermaid\ngraph TD\n  A --> B\n```";
    assert.equal(mermaidBlockType(block), "graph");

    const block2 = "```mermaid\nsequenceDiagram\n  A->>B: hello\n```";
    assert.equal(mermaidBlockType(block2), "sequenceDiagram");

    const block3 = "```\nnot mermaid\n```";
    assert.equal(mermaidBlockType(block3), null);
  });

  it("checkMermaidBlock accepts known types and rejects unknown ones", async () => {
    assert.equal((await checkMermaidBlock("```mermaid\ngraph TD\n```")).ok, true);
    assert.equal((await checkMermaidBlock("```mermaid\nerDiagram\n```")).ok, true);
    assert.equal((await checkMermaidBlock("```mermaid\nbogusDiagram\n```")).ok, false);
    assert.equal(
      (await checkMermaidBlock("```mermaid\nbogusDiagram\n```")).reason,
      "unknown diagram type",
    );
  });

  it("checkMermaidBlock rejects a gantt with an invalid date (e.g. w1)", async () => {
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 Foundation :a1, w1, 2w\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false);
    assert.ok(
      res.reason.includes("Invalid date:w1"),
      `expected Invalid date:w1, got: ${res.reason}`,
    );
  });

  it("checkMermaidBlock rejects a gantt with multiple after refs", async () => {
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 :a1, 2027-01-01, 2w\n    P01 :a2, after a1, after a1, 3w\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false);
    assert.ok(
      res.reason.includes("Task has too many fields"),
      `expected "Task has too many fields", got: ${res.reason}`,
    );
  });

  it("checkMermaidBlock accepts a well-formed gantt with absolute dates and single after refs", async () => {
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 :a1, 2027-01-01, 2w\n    P01 :a2, after a1, 3w\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, true, `expected OK, got: ${res.reason}`);
  });

  it("checkMermaidGantt requires real mermaid render (silent null would miss date errors)", async () => {
    // Structural checks alone cannot catch "Invalid date:w1" (w1 parses as an
    // unrecognized field, not a date); only mermaid.render() surfaces it. If
    // mermaid import failed and fell back to null, this block would wrongly pass.
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 :a1, w1, 2w\n```";
    const res = await checkMermaidGantt(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res.problems)}`);
    assert.ok(
      res.problems.some((p) => /Invalid date:w1/.test(p)),
      `expected Invalid date:w1, got: ${JSON.stringify(res.problems)}`,
    );
  });

  it("checkMermaidGantt rejects a task that starts before its dependency finishes", async () => {
    // P00: 2024-01-07 + 2w -> finishes 2024-01-21.
    // P01: after a1 but explicitly starts 2024-01-08 -> before P00 finishes.
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 :a1, 2024-01-07, 2w\n    P01 :a2, after a1, 2024-01-08, 3w\n```";
    const res = await checkMermaidGantt(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res.problems)}`);
    assert.ok(
      res.problems.some((p) => p.includes("dependency order violation")),
      `expected dependency order violation, got: ${JSON.stringify(res.problems)}`,
    );
  });

  it("checkMermaidGantt accepts after+duration tasks where start is implied by dependency finish", async () => {
    // P00 finishes 2024-01-21; P01 (after a1, no explicit date) starts at 2024-01-21.
    const block =
      "```mermaid\ngantt\n    dateFormat  YYYY-MM-DD\n    section S\n    P00 :a1, 2024-01-07, 2w\n    P01 :a2, after a1, 3w\n```";
    const res = await checkMermaidGantt(block);
    assert.equal(res.ok, true, `expected OK, got: ${res.problems.join("; ")}`);
  });

  it("checkMermaidBlock rejects erDiagram with UNIQUE key specifier (not PK/FK/UK)", async () => {
    const block = "```mermaid\nerDiagram\n    CUSTOMER {\n        varchar email UNIQUE\n    }\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidBlock rejects erDiagram with parens after field name (invalid attribute syntax)", async () => {
    const block =
      '```mermaid\nerDiagram\n    ENGINEER {\n        varchar phone E164 "+20"\n    }\n```';
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidBlock rejects erDiagram relationship with missing right cardinality", async () => {
    const block = "```mermaid\nerDiagram\n    CUSTOMER ||--{ OPPORTUNITY : creates\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidBlock rejects erDiagram with unquoted reserved word in relationship label", async () => {
    const block = '```mermaid\nerDiagram\n    DEPARTMENT "1" ||--o{ DEPARTMENT : assigned to\n```';
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidBlock rejects graph TD with unquoted brackets/parens in label", async () => {
    const block = "```mermaid\ngraph TD\n    Gateway[API Gateway — authN (JWKS)]\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidBlock accepts a fixed erDiagram with quoted comment instead of parens", async () => {
    const block =
      '```mermaid\nerDiagram\n    ENGINEER {\n        varchar phone "E164 +20"\n    }\n```';
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, true, `expected OK, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidStateDiagram accepts [*] pseudo-state", async () => {
    const block = "```mermaid\nstateDiagram-v2\n    [*] --> Start\n```";
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, true, `expected OK, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidStateDiagram accepts CamelCase state names", async () => {
    const block =
      "```mermaid\nstateDiagram-v2\n    Start --> Middle : event\n    Middle --> End : event\n```";
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, true, `expected OK, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidStateDiagram accepts state name with label after colon", async () => {
    const block =
      "```mermaid\nstateDiagram-v2\n    Start --> Middle : trigger event with spaces\n```";
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, true, `expected OK, got: ${JSON.stringify(res)}`);
  });

  it("checkMermaidStateDiagram rejects state name with brackets [Two Words]", async () => {
    const block = "```mermaid\nstateDiagram-v2\n    [*] --> [Two Words]\n```";
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
    assert.ok(
      res.problems.some((p) => p.includes("brackets")),
      `expected brackets problem, got: ${JSON.stringify(res)}`,
    );
  });

  it("checkMermaidStateDiagram rejects state name with quotes", async () => {
    const block = '```mermaid\nstateDiagram-v2\n    [*] --> "Quoted State"\n```';
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
    assert.ok(
      res.problems.some((p) => p.includes("quotes")),
      `expected quotes problem, got: ${JSON.stringify(res)}`,
    );
  });

  it("checkMermaidStateDiagram rejects state name with spaces", async () => {
    const block = "```mermaid\nstateDiagram-v2\n    [*] --> Two Words\n```";
    const res = checkMermaidStateDiagram(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
    assert.ok(
      res.problems.some((p) => p.includes("spaces")),
      `expected spaces problem, got: ${JSON.stringify(res)}`,
    );
  });

  it("checkMermaidBlock rejects stateDiagram with bracketed state name", async () => {
    const block = "```mermaid\nstateDiagram-v2\n    [*] --> [Two Words]\n```";
    const res = await checkMermaidBlock(block);
    assert.equal(res.ok, false, `expected rejection, got: ${JSON.stringify(res)}`);
    assert.ok(res.reason.includes("brackets"), `expected brackets reason, got: ${res.reason}`);
  });

  it("checkMermaidBlock accepts all mermaid blocks across docs (11 fixed diagrams)", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const docs = [
      path.join(ROOT, "docs/01-phases/PHASE-03-hr-organization.md"),
      path.join(ROOT, "docs/01-phases/PHASE-04-crm-sales.md"),
      path.join(ROOT, "docs/01-phases/PHASE-06-projects-properties-units.md"),
      path.join(ROOT, "docs/01-phases/PHASE-09-finance-accounting.md"),
      path.join(ROOT, "docs/01-phases/PHASE-10-support-warranty-maintenance-appointments.md"),
      path.join(ROOT, "docs/01-phases/PHASE-11-engineer-app.md"),
      path.join(ROOT, "docs/01-phases/PHASE-12-customer-app.md"),
      path.join(ROOT, "docs/01-phases/PHASE-13-executive-dashboard-reporting.md"),
      path.join(ROOT, "docs/01-phases/PHASE-14-hardening-observability-security.md"),
      path.join(ROOT, "docs/01-phases/PHASE-15-release-operations.md"),
      path.join(ROOT, "docs/03-architecture/ARCHITECTURE.md"),
    ];
    let blockCount = 0;
    for (const doc of docs) {
      const content = fs.readFileSync(doc, "utf8");
      const blocks = content.match(/```mermaid[\s\S]*?```/g) || [];
      for (const block of blocks) {
        blockCount += 1;
        const res = await checkMermaidBlock(block);
        assert.equal(res.ok, true, `${doc} block rejected: ${res.reason}`);
      }
    }
    assert.equal(blockCount, 12, `expected 12 Mermaid blocks across docs, got ${blockCount}`);
  });
});

describe("check-docs dependency parsing", () => {
  it("parseDependsOn extracts PHASE references from a Depends on body", () => {
    const body = "- P00 (Foundation): base\n- P01 (Identity Access Tenancy): auth\n";
    assert.deepEqual(parseDependsOn(body), [0, 1]);

    const body2 = "- P05 (Quotations & Contracts): contracts\n";
    assert.deepEqual(parseDependsOn(body2), [5]);

    assert.deepEqual(parseDependsOn(""), []);
    assert.deepEqual(parseDependsOn("no refs here"), []);
  });

  it("PHASE_NUM matches PHASE-NN references", () => {
    assert.equal(PHASE_NUM.exec("P05")[1], "05");
    assert.equal(PHASE_NUM.exec("PHASE-12")[1], "12");
    assert.equal(PHASE_NUM.exec("p03")[1], "03");
    // exec is not global; repeated calls start from the beginning each time.
    assert.equal(PHASE_NUM.exec("P05")[1], "05");
  });
});

describe("check-docs phase heading validation", () => {
  it("checkPhaseHeadings passes on well-formed phase content", () => {
    const content = [
      "# PHASE-00: Foundation",
      "",
      "## Status",
      "",
      "In progress",
      "",
      "## Goal",
      "",
      "do the thing",
      "",
      "## In scope",
      "",
      "- item",
      "",
      "## Out of scope",
      "",
      "- none",
      "",
      "## Requirement references",
      "",
      "- ERP_COMPANY.md: §1",
      "",
      "## Depends on",
      "",
      "- none",
      "",
      "## Layer impact (L1–L5)",
      "",
      "- L1 UI: none",
      "",
      "## Backend deliverables",
      "",
      "- service: nothing",
      "",
      "## Data model",
      "",
      "- users table",
      "",
      "## Web deliverables",
      "",
      "- erp-web: page",
      "",
      "## Mobile deliverables",
      "",
      "- customer-mobile: screen",
      "",
      "## Security & authorization rules",
      "",
      "- server-side checks",
      "",
      "## Test plan",
      "",
      "- test it",
      "",
      "## Acceptance criteria",
      "",
      "- criterion met",
      "",
      "## Risks & open decisions",
      "",
      "| # | Risk | Mitigation |",
      "| --- | --- | --- |",
      "| 1 | Open question | TBD |",
      "",
      "## Definition of done",
      "",
      "- done",
      "",
      "## Step breakdown",
      "",
      "0.1 step one",
    ].join("\n");
    assert.deepEqual(checkPhaseHeadings(content), []);
  });

  it("checkPhaseHeadings reports missing required headings", () => {
    const content = "# PHASE-00\n\n## Status\n\nIn progress\n";
    const problems = checkPhaseHeadings(content);
    assert.ok(problems.some((p) => p.includes("missing required heading: Goal")));
    assert.ok(problems.some((p) => p.includes("missing required heading: Step breakdown")));
  });

  it("checkPhaseHeadings reports headings out of §3.1 order (PHASE-01)", () => {
    const content = [
      "# PHASE-00",
      "",
      "## Status",
      "",
      "In progress",
      "",
      "## Step breakdown",
      "",
      "0.1 step one",
      "",
      "## Goal",
      "",
      "do the thing",
    ].join("\n");
    const problems = checkPhaseHeadings(content);
    assert.ok(
      problems.some((p) => p.includes("headings are not in the §3.1 required order")),
      `expected out-of-order problem, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkPhaseHeadings reports empty sections (PHASE-01 Acceptance criteria)", () => {
    const content = [
      "# PHASE-00",
      "",
      "## Status",
      "",
      "In progress",
      "",
      "## Goal",
      "",
      "do the thing",
      "",
      "## Acceptance criteria",
      "",
      "",
      "## Test plan",
      "",
      "- test it",
    ].join("\n");
    const problems = checkPhaseHeadings(content);
    assert.ok(
      problems.some((p) => p.includes("empty section: Acceptance criteria")),
      `expected empty-section problem, got: ${JSON.stringify(problems)}`,
    );
  });
});

describe("check-docs dependency graph", () => {
  it("buildDependsOnGraph builds a map of phase number -> deps", () => {
    const deps = buildDependsOnGraph(findPhaseFiles());
    assert.ok(deps.has(0));
    assert.ok(deps.has(1));
    assert.ok(deps.has(3));
  });

  it("findForwardDeps reports no forward dependencies after fixes", () => {
    const deps = buildDependsOnGraph(findPhaseFiles());
    const forward = findForwardDeps(deps);
    assert.deepEqual(forward, [], `expected no forward deps, got: ${JSON.stringify(forward)}`);
  });

  it("findCycles returns no cycles on current phase graph", () => {
    const deps = buildDependsOnGraph(findPhaseFiles());
    assert.deepEqual(findCycles(deps), []);
  });
});

describe("check-docs project rules (fail on current state, pass after fixes)", () => {
  it("PHASE-00 Status is 'In progress' (not COMPLETED)", () => {
    const status = statusBody(0);
    assert.equal(status, "In progress", `got: ${JSON.stringify(status)}`);
  });

  it("no register endpoint mentions nationalId (PHASE-01)", () => {
    const body = backendDeliverables(1);
    assert.ok(!/nationalId/i.test(body), `register body mentions nationalId: ${body}`);
  });

  it("no invented platform-service endpoints (PHASE-02)", () => {
    const body = backendDeliverables(2);
    const invented = [
      "/api/v1/request",
      "/api/v1/rate-limit/status",
      "/api/v1/notifications",
      "/api/v1/media/upload",
      "/api/v1/media/",
      "/api/v1/rabbitmq",
      "/api/v1/redis",
    ];
    for (const ep of invented) {
      assert.ok(!body.includes(ep), `invented endpoint present: ${ep}`);
    }
  });

  it("no tenancy service in PHASE-02 Backend deliverables", () => {
    const body = backendDeliverables(2);
    assert.ok(!/tenancy service/i.test(body), `tenancy service present: ${body}`);
  });

  it("acceptance criteria count == in-scope count per phase (PHASE-00 passes: 16 == 16)", () => {
    const content = readFileSync(pathJoin(PHASE_DIR, "PHASE-00-foundation.md"), "utf8");
    const problems = checkPhaseScopeVsAcceptance(content, "PHASE-00-foundation.md");
    assert.deepEqual(problems, [], `expected PHASE-00 pass, got: ${JSON.stringify(problems)}`);
  });

  it("acceptance criteria count == in-scope count per phase (PHASE-01 passes: 14 == 14)", () => {
    const content = readFileSync(
      pathJoin(PHASE_DIR, "PHASE-01-identity-access-tenancy.md"),
      "utf8",
    );
    const problems = checkPhaseScopeVsAcceptance(content, "PHASE-01-identity-access-tenancy.md");
    assert.deepEqual(problems, [], `expected PHASE-01 pass, got: ${JSON.stringify(problems)}`);
  });

  it("acceptance criteria count ≤ in-scope count per phase (PHASE-12 passes: 9 ≤ 9)", () => {
    const content = readFileSync(pathJoin(PHASE_DIR, "PHASE-12-customer-app.md"), "utf8");
    const problems = checkPhaseScopeVsAcceptance(content, "PHASE-12-customer-app.md");
    assert.deepEqual(problems, [], `expected PHASE-12 pass, got: ${JSON.stringify(problems)}`);
  });

  it("acceptance criteria count ≤ in-scope count per phase (PHASE-13 passes: 7 ≤ 7)", () => {
    const content = readFileSync(
      pathJoin(PHASE_DIR, "PHASE-13-executive-dashboard-reporting.md"),
      "utf8",
    );
    const problems = checkPhaseScopeVsAcceptance(
      content,
      "PHASE-13-executive-dashboard-reporting.md",
    );
    assert.deepEqual(problems, [], `expected PHASE-13 pass, got: ${JSON.stringify(problems)}`);
  });

  it("phase with more acceptance criteria than in-scope items passes (allowed per §7)", () => {
    // Per BOOTSTRAP_PROMPT.md §7, more acceptance criteria than in-scope items is allowed
    // as long as each in-scope bullet has ≥1 acceptance criterion.
    const content = `# PHASE-XX: Test\n\n## In scope\n- one scoped item\n\n## Acceptance criteria\n- first acceptance\n- second acceptance\n`;
    const problems = checkPhaseScopeVsAcceptance(content, "PHASE-XX-test.md");
    assert.deepEqual(
      problems,
      [],
      `expected pass for 2 acceptance vs 1 in-scope, got: ${JSON.stringify(problems)}`,
    );
  });

  it("phase with fewer acceptance criteria than in-scope items fails", () => {
    const content = `# PHASE-XX: Test\n\n## In scope\n- first scoped item\n- second scoped item\n\n## Acceptance criteria\n- one acceptance criterion\n`;
    const problems = checkPhaseScopeVsAcceptance(content, "PHASE-XX-test.md");
    assert.ok(
      problems.some((p) => p.includes("fewer than in-scope items")),
      `expected failure for 1 acceptance vs 2 in-scope, got: ${JSON.stringify(problems)}`,
    );
  });
});

describe("check-docs ROADMAP Depends-on alignment", () => {
  const deps = buildDependsOnGraph(findPhaseFiles());

  it("checkRoadmapDependsOn passes on current ROADMAP (table matches phase Depends on)", () => {
    const roadmap = readDoc("02-roadmap/ROADMAP.md");
    const problems = checkRoadmapDependsOn(roadmap, deps);
    assert.deepEqual(
      problems,
      [],
      `expected no roadmap mismatches, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkRoadmapDependsOn reports missing deps (roadmap row omits a phase Depends-on entry)", () => {
    // P05 depends on [0,1,3,4]; remove P04 (4) from its roadmap row -> should report missing.
    const roadmap = `# Roadmap\n\n| Phase | Depends on | Estimate | Focus |\n| --- | --- | --- | --- |\n| P05 Quotations & Contracts | P00, P01, P03 | 3w | Quotes, contracts |\n`;
    const problems = checkRoadmapDependsOn(roadmap, deps);
    assert.ok(
      problems.some((p) => p.includes("PHASE-05") && p.includes("missing")),
      `expected missing-dep problem, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkRoadmapDependsOn reports extra deps (roadmap row adds a phase not in Depends on)", () => {
    const roadmap = `# Roadmap\n\n| Phase | Depends on | Estimate | Focus |\n| --- | --- | --- | --- |\n| P05 Quotations & Contracts | P00, P01, P03, P04, P15 | 3w | Quotes, contracts |\n`;
    const problems = checkRoadmapDependsOn(roadmap, deps);
    assert.ok(
      problems.some((p) => p.includes("PHASE-05") && p.includes("extra")),
      `expected extra-dep problem, got: ${JSON.stringify(problems)}`,
    );
  });
});

describe("check-docs architecture doc §3.4 required sections", () => {
  const ARCH_DIR = pathJoin(ROOT, "docs", "03-architecture");

  function readArch(doc) {
    return readFileSync(pathJoin(ARCH_DIR, doc), "utf8");
  }

  it("current architecture docs pass all required sections (baseline)", () => {
    const docs = [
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
    for (const doc of docs) {
      const content = readArch(doc);
      const problems = checkArchDocSections(content, doc);
      assert.deepEqual(
        problems,
        [],
        `${doc} §3.4 sections should pass: ${JSON.stringify(problems)}`,
      );
    }
  });

  it("checkArchDocSections reports a missing required section", () => {
    const content = "# Title\n\n## Some Other Section\n\nbody\n";
    const problems = checkArchDocSections(content, "SECURITY.md");
    assert.ok(
      problems.some((p) => p.includes("missing §3.4 section: Authorization Model")),
      `expected missing-section problem, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkArchDocSections reports an empty required section", () => {
    const content =
      "# Security Architecture\n\n## Non-Negotiable Security Rules (§0.3)\n\n\n## Authorization Model\n\n\n## Another Section\n\ncontent\n";
    const problems = checkArchDocSections(content, "SECURITY.md");
    assert.ok(
      problems.some((p) => p.includes("empty §3.4 section: Authorization Model")),
      `expected empty-section problem, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkArchDocSections treats a fenced block as non-empty content", () => {
    const content =
      "# Security Architecture\n\n## Non-Negotiable Security Rules (§0.3)\n\n```\ncode\n```\n";
    const problems = checkArchDocSections(content, "SECURITY.md");
    const empty = problems.some((p) => p.includes("empty §3.4 section"));
    assert.equal(
      empty,
      false,
      `expected no empty-section problem, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkArchDocSections returns no problems for a doc without a section map", () => {
    // A doc not in the map yields a "no map" problem, which is intentional:
    // it surfaces missing maps rather than silently skipping.
    const content = "# Anything\n\n## Some Section\n\nbody\n";
    const problems = checkArchDocSections(content, "UNKNOWN.md");
    assert.ok(
      problems.some((p) => p.includes("No §3.4 section map")),
      `expected no-map problem, got: ${JSON.stringify(problems)}`,
    );
  });
});

describe("check-docs CLAUDE.md checks", () => {
  it("reports a missing docs path referenced in CLAUDE.md", () => {
    const root = mkdtempSync(pathJoin(tmpdir(), "claude-md-"));
    try {
      const content = "# Title\n\n`docs/00-requirements/NOPE.md`\n";
      const problems = checkClaudeMd(content, root);
      assert.ok(
        problems.some((p) => p.includes("missing path")),
        `expected missing-path problem, got: ${JSON.stringify(problems)}`,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("reports CLAUDE.md with more than 200 lines", () => {
    const root = mkdtempSync(pathJoin(tmpdir(), "claude-md-"));
    try {
      const content = Array.from({ length: 201 }, (_, i) => `line ${i}`).join("\n");
      const problems = checkClaudeMd(content, root);
      assert.ok(
        problems.some((p) => p.includes("has 201 lines")),
        `expected >200-lines problem, got: ${JSON.stringify(problems)}`,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("passes when all docs paths exist and line count <= 200", () => {
    const root = mkdtempSync(pathJoin(tmpdir(), "claude-md-"));
    try {
      mkdirSync(pathJoin(root, "docs", "00-requirements"), { recursive: true });
      writeFileSync(pathJoin(root, "docs", "00-requirements", "ERP_COMPANY.md"), "# x\n");
      const content = "# Title\n\n`docs/00-requirements/ERP_COMPANY.md`\n";
      const problems = checkClaudeMd(content, root);
      assert.deepEqual(problems, [], `expected no problems, got: ${JSON.stringify(problems)}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("check-docs requirement reference validation (Step E Part 1)", () => {
  const reqDir = pathJoin(ROOT, "docs", "00-requirements");

  function readReq(file) {
    return readFileSync(pathJoin(reqDir, file), "utf8");
  }

  it("buildRequirementHeadingMap extracts numbered headings from ERP_COMPANY.md", () => {
    const map = buildRequirementHeadingMap();
    assert.ok(map["ERP_COMPANY.md"], "ERP_COMPANY.md should have headings");
    // Should have at least some headings like "1. HR & Workforce" or similar
    const keys = Object.keys(map["ERP_COMPANY.md"]);
    assert.ok(keys.length > 0, "Should have extracted at least one heading");
  });

  it("buildRequirementHeadingMap extracts numbered headings from CUSTOMER_APP.md", () => {
    const map = buildRequirementHeadingMap();
    assert.ok(map["CUSTOMER_APP.md"], "CUSTOMER_APP.md should have headings");
    const keys = Object.keys(map["CUSTOMER_APP.md"]);
    assert.ok(keys.length > 0, "Should have extracted at least one heading");
  });

  it("buildRequirementHeadingMap extracts numbered headings from ENGINEER_APP.md", () => {
    const map = buildRequirementHeadingMap();
    assert.ok(map["ENGINEER_APP.md"], "ENGINEER_APP.md should have headings");
    const keys = Object.keys(map["ENGINEER_APP.md"]);
    assert.ok(keys.length > 0, "Should have extracted at least one heading");
  });

  it("extractRequirementReferences parses valid requirement references", () => {
    const body = [
      "- ERP_COMPANY.md: §1 (HR & Workforce — user roles, authentication)",
      "- CUSTOMER_APP.md: §13 (Activity History)",
      "- ENGINEER_APP.md: §1 (Login & Account Security)",
    ].join("\n");
    const refs = extractRequirementReferences(body);
    assert.equal(refs.length, 3);
    assert.equal(refs[0].file, "ERP_COMPANY.md");
    assert.equal(refs[0].section, "1");
    assert.equal(refs[1].file, "CUSTOMER_APP.md");
    assert.equal(refs[1].section, "13");
    assert.equal(refs[2].file, "ENGINEER_APP.md");
    assert.equal(refs[2].section, "1");
  });

  it("extractRequirementReferences ignores non-reference lines", () => {
    const body = [
      "- Some random text without a section reference",
      "Plain paragraph",
      "- ERP_COMPANY.md: §1 (Valid reference)",
    ].join("\n");
    const refs = extractRequirementReferences(body);
    assert.equal(refs.length, 1);
    assert.equal(refs[0].file, "ERP_COMPANY.md");
  });

  it("validateRequirementReference accepts valid reference to existing heading", () => {
    const headingMap = buildRequirementHeadingMap();
    const ref = {
      file: "ERP_COMPANY.md",
      section: "1",
      description: "HR & Workforce",
      raw: "- ERP_COMPANY.md: §1 (HR & Workforce — user roles, authentication)",
    };
    const err = validateRequirementReference(ref, headingMap);
    assert.equal(err, null, `expected valid reference to pass, got: ${err}`);
  });

  it("validateRequirementReference rejects reference to non-existent file", () => {
    const headingMap = buildRequirementHeadingMap();
    const ref = {
      file: "NONEXISTENT.md",
      section: "1",
      description: "Something",
      raw: "- NONEXISTENT.md: §1 (Something)",
    };
    const err = validateRequirementReference(ref, headingMap);
    assert.ok(err !== null, "expected error for non-existent file");
    assert.ok(err.includes("Unknown requirement file"));
  });

  it("validateRequirementReference rejects reference to non-existent section number", () => {
    const headingMap = buildRequirementHeadingMap();
    const ref = {
      file: "ERP_COMPANY.md",
      section: "99",
      description: "Fake Section",
      raw: "- ERP_COMPANY.md: §99 (Fake Section)",
    };
    const err = validateRequirementReference(ref, headingMap);
    assert.ok(err !== null, "expected error for non-existent section");
    assert.ok(err.includes("not found"));
  });

  it("validateRequirementReference rejects reference with mismatched description", () => {
    const headingMap = buildRequirementHeadingMap();
    const ref = {
      file: "ERP_COMPANY.md",
      section: "1",
      description: "Completely Different Description",
      raw: "- ERP_COMPANY.md: §1 (Completely Different Description)",
    };
    const err = validateRequirementReference(ref, headingMap);
    assert.ok(err !== null, "expected error for mismatched description");
    assert.ok(err.includes("mismatch"));
  });

  it("validateRequirementReference rejects CUSTOMER_APP.md §5 'أعمال العزل' (list item, not a heading)", () => {
    const headingMap = buildRequirementHeadingMap();
    const ref = {
      file: "CUSTOMER_APP.md",
      section: "5",
      description: "أعمال العزل",
      raw: "- CUSTOMER_APP.md: §5 (أعمال العزل)",
    };
    const err = validateRequirementReference(ref, headingMap);
    assert.ok(err !== null, `expected error for CUSTOMER_APP.md §5, got: ${err}`);
    assert.ok(err.includes("mismatch"), `expected mismatch error, got: ${err}`);
  });

  it("validateRequirementReference fails only at §3 when §1 Home Dashboard is valid but §3 Quote requests is not", () => {
    const headingMap = buildRequirementHeadingMap();
    // CUSTOMER_APP.md §1 is "الم principale – Home Dashboard" → Home Dashboard matches.
    const ref1 = {
      file: "CUSTOMER_APP.md",
      section: "1",
      description: "Home Dashboard",
      raw: "- CUSTOMER_APP.md: §1 (Home Dashboard)",
    };
    const err1 = validateRequirementReference(ref1, headingMap);
    assert.equal(err1, null, `expected §1 Home Dashboard to pass, got: ${err1}`);

    // CUSTOMER_APP.md §3 is "مراحل التشطيب – Project Progress" → "Quote requests" does not match.
    const ref3 = {
      file: "CUSTOMER_APP.md",
      section: "3",
      description: "Quote requests",
      raw: "- CUSTOMER_APP.md: §3 (Quote requests)",
    };
    const err3 = validateRequirementReference(ref3, headingMap);
    assert.ok(err3 !== null, `expected error for CUSTOMER_APP.md §3 Quote requests, got: ${err3}`);
    assert.ok(err3.includes("mismatch"), `expected mismatch error for §3, got: ${err3}`);
  });
});

describe("check-docs acceptance criteria checkbox format (Step E Part 1)", () => {
  it("checkAcceptanceCriteriaCheckboxes passes with checkbox format", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Acceptance criteria",
      "",
      "- [ ] First criterion",
      "- [x] Second criterion (done)",
      "- [ ] Third criterion",
    ].join("\n");
    const problems = checkAcceptanceCriteriaCheckboxes(content, "PHASE-XX-test.md");
    assert.deepEqual(
      problems,
      [],
      `expected pass with checkboxes, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkAcceptanceCriteriaCheckboxes fails when bullets lack checkbox format", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Acceptance criteria",
      "",
      "- First criterion without checkbox",
      "- Second criterion also missing checkbox",
    ].join("\n");
    const problems = checkAcceptanceCriteriaCheckboxes(content, "PHASE-XX-test.md");
    assert.ok(problems.length > 0, "expected failure for missing checkboxes");
    assert.ok(problems.some((p) => p.includes("missing checkbox format")));
  });

  it("checkAcceptanceCriteriaCheckboxes fails when mixed checkbox and non-checkbox", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Acceptance criteria",
      "",
      "- [ ] Has checkbox",
      "- Missing checkbox",
    ].join("\n");
    const problems = checkAcceptanceCriteriaCheckboxes(content, "PHASE-XX-test.md");
    assert.ok(problems.length > 0, "expected failure for mixed format");
    assert.ok(problems.some((p) => p.includes("missing checkbox format")));
  });

  it("checkAcceptanceCriteriaCheckboxes passes when no acceptance criteria section", () => {
    const content = "# PHASE-XX: Test\n\n## Goal\n\ndo something\n";
    const problems = checkAcceptanceCriteriaCheckboxes(content, "PHASE-XX-test.md");
    assert.deepEqual(problems, [], "expected pass when no acceptance criteria section");
  });

  it("checkAcceptanceCriteriaCheckboxes passes when acceptance criteria section is empty", () => {
    const content = ["# PHASE-XX: Test", "", "## Acceptance criteria", ""].join("\n");
    const problems = checkAcceptanceCriteriaCheckboxes(content, "PHASE-XX-test.md");
    assert.deepEqual(problems, [], "expected pass when acceptance criteria section is empty");
  });
});

describe("check-docs step breakdown CI verification targets (Step E Part 1)", () => {
  it("checkStepBreakdownCiTargets passes when steps have CI: lines in step breakdown", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Step breakdown",
      "",
      "0.1 First step description CI: npm run build",
      "0.2 Second step description CI: pnpm test",
    ].join("\n");
    const problems = checkStepBreakdownCiTargets(content, "PHASE-XX-test.md");
    assert.deepEqual(
      problems,
      [],
      `expected pass with CI targets, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkStepBreakdownCiTargets fails when step has no CI: line", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Step breakdown",
      "",
      "0.1 First step with no CI reference",
    ].join("\n");
    const problems = checkStepBreakdownCiTargets(content, "PHASE-XX-test.md");
    assert.ok(problems.length > 0, "expected failure for missing CI target");
    assert.ok(problems.some((p) => p.includes('missing "CI:" line')));
  });

  it("checkStepBreakdownCiTargets passes when no step breakdown section", () => {
    const content = "# PHASE-XX: Test\n\n## Goal\n\ndo something\n";
    const problems = checkStepBreakdownCiTargets(content, "PHASE-XX-test.md");
    assert.deepEqual(problems, [], "expected pass when no step breakdown section");
  });

  it("checkStepBreakdownCiTargets passes when step breakdown is empty", () => {
    const content = ["# PHASE-XX: Test", "", "## Step breakdown", ""].join("\n");
    const problems = checkStepBreakdownCiTargets(content, "PHASE-XX-test.md");
    assert.deepEqual(problems, [], "expected pass when step breakdown is empty");
  });

  it("checkStepBreakdownCiTargets passes when step has CI: in continuation line", () => {
    const content = [
      "# PHASE-XX: Test",
      "",
      "## Step breakdown",
      "",
      "0.1 First step description",
      "CI: npm run build",
      "0.2 Second step description CI: pnpm test",
    ].join("\n");
    const problems = checkStepBreakdownCiTargets(content, "PHASE-XX-test.md");
    assert.deepEqual(
      problems,
      [],
      `expected pass with CI in continuation, got: ${JSON.stringify(problems)}`,
    );
  });
});

describe("check-docs Mermaid erDiagram UUIDv7 id type validation (Step E Part 1)", () => {
  it("checkMermaidErDiagramIntIds rejects 'int' type for PK field", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    CUSTOMER {",
      "        int id PK",
      "        varchar name",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.ok(problems.length > 0, "expected failure for int PK");
    assert.ok(problems.some((p) => p.includes("int") && p.includes("PK")));
  });

  it("checkMermaidErDiagramIntIds rejects 'int' type for FK field", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    ORDER {",
      "        int customer_id FK",
      "        varchar details",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.ok(problems.length > 0, "expected failure for int FK");
    assert.ok(problems.some((p) => p.includes("int") && p.includes("FK")));
  });

  it("checkMermaidErDiagramIntIds rejects 'int' type for field ending in _id", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    USER {",
      "        int user_id",
      "        varchar name",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.ok(problems.length > 0, "expected failure for int _id field");
    assert.ok(problems.some((p) => p.includes("int") && p.includes("user_id")));
  });

  it("checkMermaidErDiagramIntIds passes with 'uuid' type for PK", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    CUSTOMER {",
      "        uuid id PK",
      "        varchar name",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.deepEqual(problems, [], `expected pass with uuid PK, got: ${JSON.stringify(problems)}`);
  });

  it("checkMermaidErDiagramIntIds passes with 'uuidv7' type for PK", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    CUSTOMER {",
      "        uuidv7 id PK",
      "        varchar name",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.deepEqual(
      problems,
      [],
      `expected pass with uuidv7 PK, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkMermaidErDiagramIntIds passes with non-ID int fields", () => {
    const block = [
      "```mermaid",
      "erDiagram",
      "    PRODUCT {",
      "        uuid id PK",
      "        int quantity",
      "        int price_minor_units",
      "        varchar name",
      "    }",
      "```",
    ].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.deepEqual(
      problems,
      [],
      `expected pass with non-ID int fields, got: ${JSON.stringify(problems)}`,
    );
  });

  it("checkMermaidErDiagramIntIds passes with empty erDiagram", () => {
    const block = ["```mermaid", "erDiagram", "```"].join("\n");
    const problems = checkMermaidErDiagramIntIds(block);
    assert.deepEqual(problems, [], "expected pass with empty erDiagram");
  });
});

describe("check-docs requirement reference format", () => {
  it("rejects invented headings and file:line references", async () => {
    const { checkReferenceFormat } = await import("./check-docs.mjs");
    assert.equal(checkReferenceFormat("- CUSTOMER_APP.md: التاسعة: حذف الحساب").length, 1);
    assert.equal(checkReferenceFormat("- CUSTOMER_APP.md:5 **Sign Up**").length, 1);
    assert.equal(checkReferenceFormat("- CUSTOMER_APP.md: §1 (Home Dashboard)").length, 0);
    assert.equal(checkReferenceFormat("- CUSTOMER_APP.md: قواعد الأمان والحوكمة").length, 0);
  });
});

describe("check-docs phase file name validation (§3 canonical list)", () => {
  it("EXPECTED_PHASE_FILES has exactly 16 entries (PHASE-00 .. PHASE-15)", () => {
    assert.equal(EXPECTED_PHASE_FILES.length, 16);
  });

  it("EXPECTED_PHASE_FILES includes the canonical PHASE-08-procurement-suppliers.md", () => {
    assert.ok(
      EXPECTED_PHASE_FILES.includes("PHASE-08-procurement-suppliers.md"),
      "missing canonical PHASE-08 name",
    );
  });

  it("checkPhaseFiles reports missing phase file when one is absent", async () => {
    const errors = [];
    const fail = (msg) => errors.push(msg);
    // Use injected listFiles that omits one expected file
    const listFiles = () =>
      EXPECTED_PHASE_FILES.filter((f) => f !== "PHASE-08-procurement-suppliers.md");
    const readFile = () =>
      "# Test\n\n## Status\n\nIn progress\n\n## Goal\n\nx\n\n## In scope\n\n- item\n\n## Out of scope\n\nx\n\n## Requirement references\n\nx\n\n## Depends on\n\nNone\n\n## Layer impact (L1–L5)\n\nx\n\n## Backend deliverables\n\nx\n\n## Data model\n\nx\n\n## Web deliverables\n\nx\n\n## Mobile deliverables\n\nx\n\n## Security & authorization rules\n\nx\n\n## Test plan\n\nx\n\n## Acceptance criteria\n\n- [ ] item\n\n## Risks & open decisions\n\nx\n\n## Definition of done\n\nx\n\n## Step breakdown\n\nx\n";
    await checkPhaseFiles(null, { listFiles, readFile, fail });
    assert.ok(
      errors.some((e) => e.includes("Missing phase file: PHASE-08-procurement-suppliers.md")),
      "should report missing phase file",
    );
  });

  it("checkPhaseFiles reports unexpected (extra/misnamed) phase file", async () => {
    const errors = [];
    const fail = (msg) => errors.push(msg);
    // Use injected listFiles that includes a non-canonical file
    const listFiles = () => [...EXPECTED_PHASE_FILES, "PHASE-08-procurement.md", "PHASE-99-foo.md"];
    const readFile = () =>
      "# Test\n\n## Status\n\nIn progress\n\n## Goal\n\nx\n\n## In scope\n\n- item\n\n## Out of scope\n\nx\n\n## Requirement references\n\nx\n\n## Depends on\n\nNone\n\n## Layer impact (L1–L5)\n\nx\n\n## Backend deliverables\n\nx\n\n## Data model\n\nx\n\n## Web deliverables\n\nx\n\n## Mobile deliverables\n\nx\n\n## Security & authorization rules\n\nx\n\n## Test plan\n\nx\n\n## Acceptance criteria\n\n- [ ] item\n\n## Risks & open decisions\n\nx\n\n## Definition of done\n\nx\n\n## Step breakdown\n\nx\n";
    await checkPhaseFiles(null, { listFiles, readFile, fail });
    assert.ok(
      errors.some((e) =>
        e.includes("Unexpected phase file outside §3 canonical list: PHASE-08-procurement.md"),
      ),
      "should report misnamed PHASE-08",
    );
    assert.ok(
      errors.some((e) =>
        e.includes("Unexpected phase file outside §3 canonical list: PHASE-99-foo.md"),
      ),
      "should report extra PHASE-99",
    );
  });

  it("checkPhaseFiles passes when all 16 canonical files are present and valid", async () => {
    const errors = [];
    const fail = (msg) => errors.push(msg);
    // Use injected listFiles with all canonical files
    const listFiles = () => EXPECTED_PHASE_FILES;
    const readFile = () =>
      "# Test\n\n## Status\n\nIn progress\n\n## Goal\n\nx\n\n## In scope\n\n- item\n\n## Out of scope\n\nx\n\n## Requirement references\n\nx\n\n## Depends on\n\nNone\n\n## Layer impact (L1–L5)\n\nx\n\n## Backend deliverables\n\nx\n\n## Data model\n\nx\n\n## Web deliverables\n\nx\n\n## Mobile deliverables\n\nx\n\n## Security & authorization rules\n\nx\n\n## Test plan\n\nx\n\n## Acceptance criteria\n\n- [ ] item\n\n## Risks & open decisions\n\nx\n\n## Definition of done\n\nx\n\n## Step breakdown\n\nx\n";
    await checkPhaseFiles(null, { listFiles, readFile, fail });
    assert.equal(errors.length, 0, `expected no errors, got: ${JSON.stringify(errors)}`);
  });
});
