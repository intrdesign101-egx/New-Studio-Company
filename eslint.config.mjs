/**
 * Root ESLint flat config (v10) for Neo-Studio Platform.
 *
 * Scope: the JavaScript/tooling tier (config files, scripts, workflows glue).
 * TypeScript is linted by oxlint (see ADR-0017): the pinned TypeScript 7.1.2
 * has no compatible typescript-eslint release (latest 8.77.0 supports
 * TypeScript < 6.1.0 and refuses to load on TS 7), so ESLint cannot parse
 * this repository's TypeScript. ESLint remains the flat-config source shared
 * with `packages/config-eslint` for the JS tier.
 */
export default [
  {
    files: ["**/*.{js,mjs,cjs}"],
    ignores: [
      "node_modules/**",
      "**/dist/**",
      "**/coverage/**",
      "**/.expo/**",
      "**/expo-export/**",
    ],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
    },
    rules: {
      "no-debugger": "error",
      "no-console": "warn",
      "consistent-return": ["error", { treatUndefinedAsUnspecified: true }],
      "prefer-const": "error",
    },
  },
];
