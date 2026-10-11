import { defineConfig } from "eslint/config";
import globals from "globals";

import { reactConfig } from "./react.js";
import { tailwindConfig } from "./tailwind.js";

/**
 * A custom ESLint configuration for libraries that use React.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const config = defineConfig([
  ...reactConfig,
  ...tailwindConfig,
  {
    name: "workspace/react",
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.serviceworker,
        ...globals.browser,
      },
    },
  },
]);
