import { fileURLToPath } from "node:url";

import betterTailwindcss from "eslint-plugin-better-tailwindcss";
import { defineConfig } from "eslint/config";

const tailwindDirectory = fileURLToPath(new URL("../ui/", import.meta.url));
const tailwindEntryPoint = fileURLToPath(new URL("../ui/src/styles/globals.css", import.meta.url));

/** @type {import("eslint").Linter.Config[]} */
export const tailwindConfig = defineConfig([
  {
    name: "workspace/tailwind",
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    ...betterTailwindcss.configs.correctness,
    rules: {
      ...betterTailwindcss.configs.correctness.rules,
      "better-tailwindcss/no-duplicate-classes": "error",
      "better-tailwindcss/no-unnecessary-whitespace": "error",
    },
    settings: {
      "better-tailwindcss": {
        cwd: tailwindDirectory,
        entryPoint: tailwindEntryPoint,
      },
    },
  },
]);
