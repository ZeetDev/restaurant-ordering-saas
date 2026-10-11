import { defineConfig } from "eslint/config";
import globals from "globals";

import { config as baseConfig } from "./base.js";

/** @type {import("eslint").Linter.Config[]} */
export const nodeConfig = defineConfig([
  ...baseConfig,
  {
    name: "workspace/node",
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
]);
