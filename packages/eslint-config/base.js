import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import turboPlugin from "eslint-plugin-turbo";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

/**
 * A shared ESLint configuration for the repository.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const config = defineConfig([
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    name: "workspace/base",
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
    plugins: {
      "simple-import-sort": simpleImportSort,
      turbo: turboPlugin,
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],
      eqeqeq: ["error", "always", { null: "ignore" }],
      "simple-import-sort/exports": "error",
      "simple-import-sort/imports": "error",
      "turbo/no-undeclared-env-vars": "warn",
    },
  },
  // Keep this after every rule preset so ESLint never fights Prettier.
  eslintConfigPrettier,
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/.turbo/**",
    "**/build/**",
    "**/coverage/**",
    "**/dist/**",
    "**/out/**",
  ]),
]);
