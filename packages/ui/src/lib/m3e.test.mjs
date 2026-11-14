import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { cn } from "./m3e/cn.ts";
import { SHAPE_NAMES, shapeClipPath } from "./m3e/shape-library.ts";
import { getShapes, morphedShape } from "./m3e/shapes.ts";

// Google's bundled-browser package contains extensionless internal JS imports.
// Resolve only that dependency the same way the production bundler does.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier.startsWith(".") &&
      context.parentURL?.includes("/@material/material-color-utilities/")
    ) {
      const candidate = new URL(`${specifier}.js`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return nextResolve(candidate.href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { generateScheme } = await import("./m3e/color.ts");

test("shared class merging keeps Material type roles separate from text color", () => {
  assert.deepEqual(
    new Set(cn("text-body-medium text-on-surface", "text-primary").split(" ")),
    new Set(["text-body-medium", "text-primary"]),
  );
  assert.deepEqual(
    new Set(cn("text-body-medium text-on-surface", "text-title-large text-primary").split(" ")),
    new Set(["text-title-large", "text-primary"]),
  );
  assert.equal(cn("shadow-elevation-1", "shadow-elevation-3"), "shadow-elevation-3");
});

test("installed Material shapes produce finite paths throughout the loading cycle", () => {
  assert.equal(getShapes().length, 7);
  for (const fraction of [-0.5, 0, 0.25, 1, 3.5, 6.9, 7, 100.75]) {
    const points = morphedShape(fraction);
    assert.equal(points.length, 180);
    assert.ok(points.every((point) => point.length === 2 && point.every(Number.isFinite)));
  }
  for (const name of SHAPE_NAMES) {
    const path = shapeClipPath(name);
    assert.match(path, /^polygon\(/);
    assert.doesNotMatch(path, /NaN|Infinity|undefined/);
  }
});

function luminance(hex) {
  const rgb = hex.match(/[a-f0-9]{2}/gi).map((part) => parseInt(part, 16) / 255);
  return rgb
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}

test("baseline and generated Material themes keep readable text in both modes", () => {
  for (const dark of [false, true]) {
    for (const variant of ["baseline", "tonalSpot"]) {
      for (const primary of ["#6750a4", "#ba1a1a", "#805600", "#006c4c", "#006493"]) {
        const colors = generateScheme({ source: { primary }, variant, dark });
        for (const [fg, bg] of [
          ["on-primary", "primary"],
          ["on-surface", "surface"],
          ["on-secondary-container", "secondary-container"],
          ["on-error-container", "error-container"],
        ]) {
          const a = luminance(colors[fg]);
          const b = luminance(colors[bg]);
          const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          assert.ok(
            contrast >= 4.5,
            `${variant} ${primary} ${dark ? "dark" : "light"}: ${fg}/${bg} ${contrast}`,
          );
        }
      }
    }
  }
});
