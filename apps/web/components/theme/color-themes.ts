export const COLOR_THEME_STORAGE_KEY = "restaurant-color-theme";
export const DEFAULT_COLOR_THEME = "sage";

export const colorThemes = [
  {
    id: "sage",
    name: "Sage",
    primary: "#6F7D5B",
    hover: "#5C694C",
    soft: "#E9EEE4",
  },
  {
    id: "ocean",
    name: "Ocean",
    primary: "#336477",
    hover: "#285264",
    soft: "#E4EFF3",
  },
  {
    id: "clay",
    name: "Clay",
    primary: "#A64F3C",
    hover: "#89402F",
    soft: "#F7E8E3",
  },
  {
    id: "plum",
    name: "Plum",
    primary: "#76566F",
    hover: "#61465C",
    soft: "#F1E8EF",
  },
  {
    id: "indigo",
    name: "Indigo",
    primary: "#52638F",
    hover: "#414F75",
    soft: "#E8EBF5",
  },
  {
    id: "marigold",
    name: "Marigold",
    primary: "#9B6B13",
    hover: "#7E560E",
    soft: "#FAF0D9",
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
