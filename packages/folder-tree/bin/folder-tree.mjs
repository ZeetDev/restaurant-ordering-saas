#!/usr/bin/env node

import { mkdir, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import process from "node:process";

const DEFAULT_IGNORES = new Set([
  ".git",
  ".next",
  ".turbo",
  "coverage",
  "dist",
  "node_modules",
  "TREE.md",
]);

function printHelp() {
  console.log(`Usage: folder-tree [path] [options]

Options:
  -d, --depth <number>  Limit how deeply folders are scanned
  -o, --output <file>   Save the tree to a file
  -h, --help            Show this help message`);
}

function parseArguments(arguments_) {
  const options = {
    depth: Number.POSITIVE_INFINITY,
    output: undefined,
    root: ".",
  };

  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];

    if (argument === "-h" || argument === "--help") {
      printHelp();
      process.exit(0);
    }

    if (argument === "-d" || argument === "--depth") {
      const value = Number(arguments_[index + 1]);
      if (!Number.isInteger(value) || value < 0) {
        throw new Error("--depth must be a non-negative integer.");
      }
      options.depth = value;
      index += 1;
      continue;
    }

    if (argument === "-o" || argument === "--output") {
      const value = arguments_[index + 1];
      if (!value) throw new Error("--output requires a file path.");
      options.output = value;
      index += 1;
      continue;
    }

    if (argument.startsWith("-")) {
      throw new Error(`Unknown option: ${argument}`);
    }

    options.root = argument;
  }

  return options;
}

async function listDirectory(directory, prefix, depth, maxDepth, lines) {
  if (depth > maxDepth) return;

  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    lines.push(`${prefix}[unable to read: ${error.code ?? "error"}]`);
    return;
  }

  const visibleEntries = entries
    .filter((entry) => !DEFAULT_IGNORES.has(entry.name))
    .sort((left, right) => {
      if (left.isDirectory() !== right.isDirectory()) {
        return left.isDirectory() ? -1 : 1;
      }
      return left.name.localeCompare(right.name, undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });

  for (const [index, entry] of visibleEntries.entries()) {
    const isLast = index === visibleEntries.length - 1;
    const connector = isLast ? "└── " : "├── ";
    const suffix = entry.isDirectory() ? "/" : "";
    lines.push(`${prefix}${connector}${entry.name}${suffix}`);

    if (entry.isDirectory() && !entry.isSymbolicLink()) {
      await listDirectory(
        resolve(directory, entry.name),
        `${prefix}${isLast ? "    " : "│   "}`,
        depth + 1,
        maxDepth,
        lines,
      );
    }
  }
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const root = resolve(options.root);
  const lines = [`${basename(root)}/`];

  await listDirectory(root, "", 1, options.depth, lines);
  const tree = `${lines.join("\n")}\n`;

  if (options.output) {
    const output = resolve(options.output);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, tree, "utf8");
    console.log(`Folder tree written to ${output}`);
    return;
  }

  process.stdout.write(tree);
}

main().catch((error) => {
  console.error(`folder-tree: ${error.message}`);
  process.exitCode = 1;
});
