import pluginReactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";

import { config as baseConfig } from "./base.js";

/** @type {import("eslint").Linter.Config[]} */
export const reactConfig = defineConfig([...baseConfig, pluginReactHooks.configs.flat.recommended]);
