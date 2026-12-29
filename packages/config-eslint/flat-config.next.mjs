/**
 * ESLint flat config — Next.js App Router preset.
 *
 * Enforces rules for the web frontend (L1 UI: apps/erp-web).
 * Next.js 16 App Router with React 19 and Turborepo 2.11.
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
      // Next.js App Router specific
      "@next/next/no-img-element": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { tsconfig: "tsconfig.json" }],
      // Security headers enforced at gateway; no bypass in code
      "no-dangling-html-unknown-attributes": "error",
      // No relative imports across workspace packages
      "no-restricted-imports": "error",
    },
    ignores: ["node_modules/", "dist/", "coverage/"],
  },
];
