import type { M3Theme } from "@workspace/ui/components/m3e/m3-theme-provider";

export const COLOR_THEME_STORAGE_KEY = "restaurant-color-theme";
// Keep existing stored IDs compatible; the old default now selects M3E baseline.
export const DEFAULT_COLOR_THEME = "achromatic";
const themes = [
  ["achromatic", "M3 Expressive", "#6750a4"],
  ["red", "Red", "#ba1a1a"],
  ["rose", "Rose", "#984061"],
  ["orange", "Orange", "#995320"],
  ["amber", "Amber", "#805600"],
  ["lime", "Lime", "#596400"],
  ["emerald", "Emerald", "#006c4c"],
  ["teal", "Teal", "#006a60"],
  ["sky", "Sky", "#006493"],
  ["blue", "Blue", "#415f91"],
  ["violet", "Violet", "#6750a4"],
  ["fuchsia", "Fuchsia", "#854495"],
  ["slate", "Slate", "#5f5e62"],
] as const;

export const colorThemes = themes.map(([id, name, primary]) => ({ id, name, primary }));
export type ColorThemeId = (typeof themes)[number][0];
export function isColorThemeId(value: unknown): value is ColorThemeId {
  return colorThemes.some((theme) => theme.id === value);
}
export function m3ThemeForColor(id: ColorThemeId): Partial<M3Theme> {
  return {
    source: { primary: colorThemes.find((theme) => theme.id === id)?.primary ?? "#6750a4" },
    variant: id === DEFAULT_COLOR_THEME ? "baseline" : "tonalSpot",
    motion: "expressive",
    shapeScale: 1,
  };
}
const allowedColorThemes = colorThemes.map((theme) => theme.id);
export const COLOR_THEME_BOOT_SCRIPT = `
(function () {
  var fallback = ${JSON.stringify(DEFAULT_COLOR_THEME)};
  try {
    var value = window.localStorage.getItem(${JSON.stringify(COLOR_THEME_STORAGE_KEY)});
    var allowed = ${JSON.stringify(allowedColorThemes)};
    document.documentElement.dataset.colorTheme = allowed.indexOf(value) >= 0 ? value : fallback;
  } catch (_) {
    document.documentElement.dataset.colorTheme = fallback;
  }
})();
`;
