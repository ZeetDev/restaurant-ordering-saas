import { nextJsConfig } from "@workspace/eslint-config/next-js";
import { defineConfig, globalIgnores } from "eslint/config";

/** @type {import("eslint").Linter.Config} */
export default defineConfig([nextJsConfig, globalIgnores([".impeccable/**"])]);
