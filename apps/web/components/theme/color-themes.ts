export const COLOR_THEME_STORAGE_KEY = "restaurant-color-theme";
export const DEFAULT_COLOR_THEME = "achromatic";

export const colorThemes = [
  {
    id: "achromatic",
    name: "Default",
    primary: "var(--restaurant-color-achromatic-primary)",
    hover: "var(--restaurant-color-achromatic-hover)",
    soft: "var(--restaurant-color-achromatic-soft)",
  },
  {
    id: "red",
    name: "Red",
    primary: "var(--color-red-400)",
    hover: "var(--color-red-500)",
    soft: "var(--color-red-50)",
  },
  {
    id: "rose",
    name: "Rose",
    primary: "var(--color-rose-400)",
    hover: "var(--color-rose-500)",
    soft: "var(--color-rose-50)",
  },
  {
    id: "orange",
    name: "Orange",
    primary: "var(--color-orange-400)",
    hover: "var(--color-orange-500)",
    soft: "var(--color-orange-50)",
  },
  {
    id: "amber",
    name: "Amber",
    primary: "var(--color-amber-400)",
    hover: "var(--color-amber-500)",
    soft: "var(--color-amber-50)",
  },
  {
    id: "lime",
    name: "Lime",
    primary: "var(--color-lime-400)",
    hover: "var(--color-lime-500)",
    soft: "var(--color-lime-50)",
  },
  {
    id: "emerald",
    name: "Emerald",
    primary: "var(--color-emerald-400)",
    hover: "var(--color-emerald-500)",
    soft: "var(--color-emerald-50)",
  },
  {
    id: "teal",
    name: "Teal",
    primary: "var(--color-teal-400)",
    hover: "var(--color-teal-500)",
    soft: "var(--color-teal-50)",
  },
  {
    id: "sky",
    name: "Sky",
    primary: "var(--color-sky-400)",
    hover: "var(--color-sky-500)",
    soft: "var(--color-sky-50)",
  },
  {
    id: "blue",
    name: "Blue",
    primary: "var(--color-blue-400)",
    hover: "var(--color-blue-500)",
    soft: "var(--color-blue-50)",
  },
  {
    id: "violet",
    name: "Violet",
    primary: "var(--color-violet-400)",
    hover: "var(--color-violet-500)",
    soft: "var(--color-violet-50)",
  },
  {
    id: "fuchsia",
    name: "Fuchsia",
    primary: "var(--color-fuchsia-400)",
    hover: "var(--color-fuchsia-500)",
    soft: "var(--color-fuchsia-50)",
  },
  {
    id: "slate",
    name: "Slate",
    primary: "var(--color-slate-400)",
    hover: "var(--color-slate-500)",
    soft: "var(--color-slate-50)",
  },
] as const;

export type ColorThemeId = (typeof colorThemes)[number]["id"];

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return colorThemes.some((theme) => theme.id === value);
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
