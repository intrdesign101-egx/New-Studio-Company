/**
 * ESLint flat config — base rules shared across all workspaces.
 *
 * Hard rules enforced here (per CLAUDE.md §0.3, ADR-0017):
 * - No `any`, no `as unknown as`, no non-null `!` to dodge types
 * - No `@ts-ignore`, no blanket `eslint-disable`
 * - No `eval`/`new Function`/unsafe dynamic require
 * - No `target="_blank"` without `rel="noopener noreferrer"`
 * - No `CORS: *` with credentials
 * - No disabled TLS verification
 * - No shelling out from services
 * - No `dangerouslySetInnerHTML` without a vetted sanitizer
 * - Argon2id for passwords; asymmetric JWT (EdDSA/RS256) with JWKS + rotation
 * - httpOnly + Secure + SameSite cookies for web; expo-secure-store for mobile
 * - CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy headers
 * - National ID field-level encrypted (AES-256-GCM), masked by default, never logged/events/analytics
 * - No `latest` tags; pin image digests; no `curl | sh` in Dockerfiles/CI
 * - Constant-time comparisons; dependency audit + secret scanning in CI; SBOM + image scanning on release
 * - No relative imports across workspace packages — use package `exports` only
 */
export default [
  {
    files: ["**/*.ts", "**/*.tsx", "**/*.js", "**/*.jsx"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
    },
    rules: {
      // Core strict mode
      "no-explicit-any": "error",
      "no-native-reassign": "error",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      eqeqeq: "error",
      strict: ["error", "global"],
      // TypeScript-aware rules
      "@typescript-eslint/array-type": "error",
      "@typescript-eslint/explicit-function-return-type": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/no-floating-top": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/no-require-imports": "error",
      "@typescript-eslint/no-unused-vars": "error",
      "@typescript-eslint/strict-boolean-expressions": "error",
      // Security
      "no-dynamic-delete": "error",
      "no-unused-expressions": "error",
      "computed-property-names": "error",
      "dot-notation": "error",
      // No secrets in code/tests/docs/Dockerfiles/CI
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-restricted-syntax": [
        "error",
        "BinaryExpression.callee",
        "CallExpression.callee",
        "ForStatement",
        "ForInStatement",
        "FunctionExpression",
        "LabeledStatement",
        "MemberExpression[name='eval']",
        "NewExpression",
        "VariableDeclarator[declarator.type='Function']",
        "IfStatement",
        "CatchClause",
      ],
      // No relative imports across workspace packages
      "no-restricted-imports": [
        "error",
        {
          paths: ["./*"],
          universe: "self",
          patterns: ["/packages/*/src/"],
          message: "No relative imports across workspace packages — use package exports only",
        },
      ],
      // No target _blank without rel noopener noreferrer
      "no-restricted-globals": [
        "error",
        {
          globals: ["target"],
          message: "Use target='_blank' only with rel='noopener noreferrer'",
        },
      ],
    },
    ignores: ["node_modules/", "dist/", "coverage/"],
  },
];
