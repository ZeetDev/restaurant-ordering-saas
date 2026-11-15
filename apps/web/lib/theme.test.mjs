import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

// The upstream color package contains extensionless ESM imports intended for a
// bundler. Resolve those in this Node-only regression test without changing it.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && context.parentURL?.includes("material-color-utilities/")) {
      const url = new URL(`${specifier}.js`, context.parentURL);
      if (existsSync(url)) return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { COLOR_ROLES, generateScheme } = await import("../../../packages/ui/src/lib/m3e/color.ts");
const { DEFAULT_M3_THEME, loadTheme, parseTheme } =
  await import("../../../packages/ui/src/lib/m3e/theme.ts");
const { sourceFromSwatches } = await import("../../../packages/ui/src/lib/m3e/vibrant.ts");
const { COLOR_THEME_BOOT_SCRIPT, M3_THEME_STORAGE_KEY } =
  await import("../components/theme/color-themes.ts");
const { themeColors } = await import("../data/static/theme-options.ts");

function luminance(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((part) => parseInt(part, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}
function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
const imageSwatches = [
  { name: "Vibrant", hex: "#00796B", population: 50 },
  { name: "Muted", hex: "#887766", population: 30 },
  { name: "DarkMuted", hex: "#223322", population: 20 },
  { name: "LightVibrant", hex: "#FFAAC4", population: 10 },
];

function boot(entries = {}) {
  const store = new Map(Object.entries(entries));
  const styles = [];
  vm.runInNewContext(COLOR_THEME_BOOT_SCRIPT, {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: (key) => store.delete(key),
    },
    document: { createElement: () => ({}), head: { appendChild: (style) => styles.push(style) } },
  });
  return { store, styles };
}

test("all presets and image schemes generate complete readable light and dark palettes", () => {
  const sources = themeColors.map(([, primary]) => ({ source: { primary }, variant: "tonalSpot" }));
  sources.push({ source: sourceFromSwatches(imageSwatches), variant: "image" });
  sources.push({ source: { primary: "#000000" }, variant: "tonalSpot" });
  sources.push({ source: { primary: "#FFFFFF" }, variant: "tonalSpot" });
  for (const source of sources) {
    for (const dark of [false, true]) {
      const scheme = generateScheme({ ...source, dark });
      for (const role of COLOR_ROLES) assert.match(scheme[role], /^#[0-9a-f]{6}$/i, role);
      for (const [background, foreground] of [
        ["primary", "on-primary"],
        ["secondary", "on-secondary"],
        ["tertiary", "on-tertiary"],
        ["primary-container", "on-primary-container"],
        ["secondary-container", "on-secondary-container"],
        ["tertiary-container", "on-tertiary-container"],
        ["surface", "on-surface"],
        ["surface-container-highest", "on-surface-variant"],
        ["error", "on-error"],
      ])
        assert.ok(
          contrast(scheme[background], scheme[foreground]) >= 4.5,
          `${source.source.primary} ${dark ? "dark" : "light"} ${background}/${foreground}`,
        );
    }
  }
});

test("image swatches retain secondary/neutral colors and support a different seed", () => {
  const source = sourceFromSwatches(imageSwatches);
  assert.equal(source.primary, "#00796B");
  assert.equal(source.secondary, "#887766");
  assert.equal(source.neutral, "#223322");
  assert.equal(sourceFromSwatches(imageSwatches, "#FFAAC4").primary, "#FFAAC4");
  assert.equal(sourceFromSwatches([]), null);
});

test("malformed preferences cannot break theme generation", () => {
  for (const input of [
    null,
    42,
    [],
    { source: null },
    { source: { primary: "red" } },
    { variant: "invalid", contrast: "__proto__", spec: "bad", motion: null, shapeScale: -1 },
    { source: { primary: "#1565C0", secondary: "url(javascript:alert(1))", tertiary: "#FFAAC4" } },
  ]) {
    const theme = parseTheme(input);
    assert.ok(generateScheme(theme).primary);
    assert.ok(theme.shapeScale > 0);
  }
  assert.equal(parseTheme({ contrast: "__proto__" }).contrast, "standard");
  assert.equal(
    parseTheme({ source: { primary: "#1565C0", secondary: "bad" } }).source.secondary,
    undefined,
  );
});

test("image palettes survive storage and blocked/corrupt storage recovers to defaults", () => {
  const theme = {
    ...DEFAULT_M3_THEME,
    source: sourceFromSwatches(imageSwatches),
    variant: "image",
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  try {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: { getItem: () => JSON.stringify(theme) },
    });
    assert.deepEqual(loadTheme("theme", DEFAULT_M3_THEME), theme);
    globalThis.localStorage.getItem = () => "{bad";
    assert.deepEqual(loadTheme("theme", DEFAULT_M3_THEME), DEFAULT_M3_THEME);
    globalThis.localStorage.getItem = () => {
      throw Error("blocked");
    };
    assert.deepEqual(loadTheme("theme", DEFAULT_M3_THEME), DEFAULT_M3_THEME);
  } finally {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  }
});

test("cached image light/dark colors are restored before hydration", () => {
  const theme = {
    ...DEFAULT_M3_THEME,
    source: sourceFromSwatches(imageSwatches),
    variant: "image",
  };
  const colors = { light: generateScheme(theme), dark: generateScheme({ ...theme, dark: true }) };
  const { styles } = boot({ [M3_THEME_STORAGE_KEY]: JSON.stringify({ ...theme, colors }) });
  assert.equal(styles.length, 1);
  assert.equal(styles[0].id, "m3-theme");
  assert.ok(styles[0].textContent.includes(`--md-sys-color-primary:${colors.light.primary};`));
  assert.ok(styles[0].textContent.includes(`--md-sys-color-primary:${colors.dark.primary};`));
  assert.match(styles[0].textContent, /\.dark/);
  colors.light.primary = "red;}body{display:none}";
  assert.equal(
    boot({ [M3_THEME_STORAGE_KEY]: JSON.stringify({ ...theme, colors }) }).styles.length,
    0,
  );
  assert.equal(boot({ [M3_THEME_STORAGE_KEY]: "{bad" }).styles.length, 0);
});

test("legacy preferences migrate once without overwriting a custom theme", () => {
  const { store } = boot({ "restaurant-color-theme": "teal" });
  assert.equal(JSON.parse(store.get(M3_THEME_STORAGE_KEY)).source.primary, "#006a60");
  assert.equal(store.has("restaurant-color-theme"), false);
  const saved = JSON.stringify({ ...DEFAULT_M3_THEME, source: { primary: "#123456" } });
  assert.equal(
    boot({ "restaurant-color-theme": "red", [M3_THEME_STORAGE_KEY]: saved }).store.get(
      M3_THEME_STORAGE_KEY,
    ),
    saved,
  );
  assert.equal(
    boot({ "restaurant-color-theme": "unknown" }).store.has(M3_THEME_STORAGE_KEY),
    false,
  );
});
