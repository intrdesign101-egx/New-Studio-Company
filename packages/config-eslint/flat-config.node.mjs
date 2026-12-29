/**
 * ESLint flat config — Node.js workspace preset.
 *
 * Enforces Node.js‑specific security and style rules across all
 * backend services (NestJS/Fastify) and tooling.
 */
export default [
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
    },
    rules: {
      ...(await import("./flat-config.base.mjs")).default[0].rules,
      // Node-specific
      "node/no-unpublished-import": "error",
      "node/no-extraneous-dependencies": [
        "error",
        {
          devDependencies: ["eslint", "prettier", "vitest", "oxlint", "typescript"],
        },
      ],
      // Security: prevent dangerous patterns in Node
      "no-process-exit": "off", // handled by runtime
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
    ignores: ["node_modules/", "dist/", "coverage/"],
  },
];
