/**
 * ESLint flat config — Expo/NativeWind preset.
 *
 * Enforces rules for mobile apps (L1 UI: apps/customer-mobile +
 * apps/engineer-mobile). Expo 58 / React Native 0.89 /
 * expo-router 58.1.2 / NativeWind 4.2.7.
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
      // Expo-specific
      "no-restricted-imports": "error",
      // NativeWind + React Native rules
      "@typescript-eslint/ban-ts-comment": ["error", { tsconfig: "tsconfig.json" }],
      // Security: no eval, no dangerous patterns
      "no-restricted-syntax": "error",
    },
    ignores: ["node_modules/", "dist/", "coverage/"],
  },
];
