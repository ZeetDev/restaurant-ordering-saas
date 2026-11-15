import { COLOR_ROLES } from "@workspace/ui/lib/m3e/color";

export const COLOR_THEME_STORAGE_KEY = "restaurant-color-theme";
export const M3_THEME_STORAGE_KEY = "restaurant-m3-theme";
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

// Restore the full scheme before hydration. Only known roles and hex values may
// enter the stylesheet; never insert raw CSS read from browser storage.
export const COLOR_THEME_BOOT_SCRIPT = `
(function () {
  try {
    var key = ${JSON.stringify(M3_THEME_STORAGE_KEY)};
    var raw = localStorage.getItem(key);
    if (!raw) {
      var legacyKey = ${JSON.stringify(COLOR_THEME_STORAGE_KEY)};
      var legacy = localStorage.getItem(legacyKey);
      var presets = ${JSON.stringify(themes)};
      var preset = presets.find(function (entry) { return entry[0] === legacy; });
      if (preset) {
        localStorage.setItem(key, JSON.stringify({
          source: { primary: preset[2] },
          variant: legacy === ${JSON.stringify(DEFAULT_COLOR_THEME)} ? "baseline" : "tonalSpot"
        }));
        localStorage.removeItem(legacyKey);
      }
      return;
    }
    var saved = JSON.parse(raw);
    var roles = ${JSON.stringify(COLOR_ROLES)};
    var hex = /^#[0-9a-f]{6}$/i;
    if (!saved.colors || !hex.test(saved.source.primary)) return;
    var css = ["light", "dark"].map(function (mode) {
      var scheme = saved.colors[mode];
      if (!scheme || !roles.every(function (role) { return hex.test(scheme[role]); })) throw Error();
      return (mode === "dark" ? ".dark" : ":root") + "{" + roles.map(function (role) {
        return "--md-sys-color-" + role + ":" + scheme[role] + ";";
      }).join("") + "}";
    }).join("\\n");
    var style = document.createElement("style");
    style.id = "m3-theme";
    style.textContent = css;
    document.head.appendChild(style);
  } catch (_) {}
})();
`;
