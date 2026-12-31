import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Internal team board and QA kit (git-ignored).
    ".team/**",
    // Shopify's Horizon theme pulled from the dev store (git-ignored, see scripts/build-store-theme.mjs).
    "store-theme/**",
  ]),
]);

export default eslintConfig;
