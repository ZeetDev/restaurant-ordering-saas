import { fileURLToPath } from "node:url";

import betterTailwindcss from "eslint-plugin-better-tailwindcss";
import { defineConfig } from "eslint/config";

// The plugin's synckit workers compile the M3E stylesheet on first use and
// regularly exceed the 30s default on Windows; reads happen lazily at lint time.
process.env.SYNCKIT_TIMEOUT ??= "120000";

const tailwindDirectory = fileURLToPath(new URL("../ui/", import.meta.url));
const tailwindEntryPoint = fileURLToPath(new URL("../ui/src/styles/globals.css", import.meta.url));

/** @type {import("eslint").Linter.Config[]} */
export const tailwindConfig = defineConfig([
  {
    name: "workspace/tailwind",
    files: ["**/*.{js,mjs,cjs,jsx,ts,tsx}"],
    ...betterTailwindcss.configs["recommended-error"],
    rules: {
      ...betterTailwindcss.configs["recommended-error"].rules,
      "better-tailwindcss/enforce-consistent-variant-order": "error",
      // These selectors are real CSS classes in the imported M3E stylesheet.
      "better-tailwindcss/no-unknown-classes": [
        "error",
        {
          ignore: [
            "^m3-(cp-(circle|rotate|spinner|left|right|wavy-spin|wave)|icon-(auto|outline|filled)|progress-bar-[12])$",
          ],
        },
      ],

      // Prettier owns line wrapping; canonical classes cover the other disabled rules.
      "better-tailwindcss/enforce-consistent-important-position": "off",
      "better-tailwindcss/enforce-consistent-line-wrapping": "off",
      "better-tailwindcss/enforce-consistent-variable-syntax": "off",
      "better-tailwindcss/enforce-logical-properties": "off",
      "better-tailwindcss/enforce-shorthand-classes": "off",
    },
    settings: {
      "better-tailwindcss": {
        cwd: tailwindDirectory,
        detectComponentClasses: true,
        entryPoint: tailwindEntryPoint,
        rootFontSize: 16,
      },
    },
  },
]);
