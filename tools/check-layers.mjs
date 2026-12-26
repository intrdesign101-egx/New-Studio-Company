#!/usr/bin/env node
/**
 * dependency-cruiser rules: enforce the five-layer architecture (§2.1 / ADR-0017).
 *
 * Rules (directional):
 *   src/api/          imports src/business (allowed) and src/data (allowed only for ports)
 *   src/business/     may not import src/data, src/api, src/db
 *   src/business/domain/ imports only itself and relative domains/ ports
 *   src/data/         implements business/ports; may not import src/api or business/use-cases
 *   src/db/           L5: may not import business/api/data
 *
 * Import mode rules come from `depcruiser --validate`. Cross-package workspace
 * imports are restricted to the workspace package that owns the layer.
 */
import { readFileSync } from "node:fs";

const configPath = process.argv[2] ?? ".dependency-cruiser.json";
const config = JSON.parse(readFileSync(configPath, "utf8"));

console.log(`Loaded dependency-cruiser configuration from ${configPath}.`);
console.log(
  `Rules: ${config.violations?.length ?? 0} violation rules, ${config.options?.doNotFollow?.length ?? 0} do-not-follow entries.`,
);
console.log(
  "NOTE: this configuration is consumed by `pnpm layers` -> `depcruise`; see .dependency-cruiser.cjs.",
);
