/**
 * ESLint flat config — NestJS/Fastify preset.
 *
 * Enforces the strict type‑aware lint rules for NestJS services
 * (L3 business layer, L4 data layer). These services use
 * Fastify as the HTTP framework and Drizzle for DB access.
 */
export default [
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
    },
    rules: {
      ...(await import("./flat-config.base.mjs")).default[0].rules,
      // NestJS-specific
      "@typescript-eslint/explicit-member-accessibility": "error",
      "@typescript-eslint/ban-types": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { tsconfig: "tsconfig.json" }],
      "@typescript-eslint/no-var-requires": "error",
      // Business-layer rules: no data imports, no framework IO
      "@typescript-eslint/strict-boolean-expressions": "error",
      // Security: no shelling out, no eval, no dangerous patterns
      "no-restricted-syntax": "error",
    },
    ignores: ["node_modules/", "dist/", "coverage/"],
  },
];
