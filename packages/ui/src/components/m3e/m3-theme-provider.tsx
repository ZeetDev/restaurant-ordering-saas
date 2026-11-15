"use client";

import * as React from "react";

import { generateScheme, schemeToCss } from "../../lib/m3e/color";
import {
  DEFAULT_M3_THEME,
  isHexColor,
  loadTheme,
  type M3Theme,
  parseTheme,
} from "../../lib/m3e/theme";

export type { M3Theme, MotionScheme } from "../../lib/m3e/theme";
export { DEFAULT_M3_THEME } from "../../lib/m3e/theme";

type M3ThemeContextValue = {
  theme: M3Theme;
  /** change any part of the theme; the CSS variables follow at once */
  updateTheme: (patch: Partial<M3Theme>) => void;
  /**
   * Theme from one seed color (`#RRGGBB`). Keeps the current variant unless it
   * is `baseline` or `image`, which need more than a seed: those become
   * `tonalSpot`.
   */
  setSeedColor: (hex: string, patch?: Partial<M3Theme>) => void;
  /** restore `defaultTheme`, including its color palettes */
  resetTheme: () => void;
  /** the CSS this theme writes, ready to paste into a stylesheet */
  css: string;
};

const M3ThemeContext = React.createContext<M3ThemeContextValue | undefined>(undefined);

const STYLE_ID = "m3-theme";

export type M3ThemeProviderProps = {
  children: React.ReactNode;
  /** the theme before the user changes anything (and after `resetTheme`) */
  defaultTheme?: Partial<M3Theme>;
  /** localStorage key for the chosen theme */
  storageKey?: string;
  /** remember the chosen theme in localStorage (default true) */
  persist?: boolean;
};

/**
 * Generates the M3 color scheme (light + dark) for the current theme and writes
 * it to a `<style>` tag, plus the motion scheme and shape scale on `<html>`.
 * Light/dark itself is switched by the `.dark` class (see ColorModeProvider).
 *
 * The style tag is written before the browser paints, so a saved theme does
 * not flash the baseline colors first.
 */
export function M3ThemeProvider({
  children,
  defaultTheme,
  storageKey = "m3-theme",
  persist = true,
}: M3ThemeProviderProps) {
  // the caller's object may be a new one every render: only its content counts
  const defaults = React.useMemo<M3Theme>(
    () => ({ ...DEFAULT_M3_THEME, ...defaultTheme }),
    [defaultTheme],
  );
  const [theme, setThemeState] = React.useState<M3Theme>(() =>
    persist ? loadTheme(storageKey, defaults) : defaults,
  );

  const schemes = React.useMemo(() => {
    const options = {
      source: theme.source,
      variant: theme.variant,
      contrast: theme.contrast,
      spec: theme.spec,
    };
    return {
      light: generateScheme({ ...options, dark: false }),
      dark: generateScheme({ ...options, dark: true }),
    };
  }, [theme.source, theme.variant, theme.contrast, theme.spec]);
  const css = React.useMemo(
    () => `:root {\n${schemeToCss(schemes.light)}\n}\n.dark {\n${schemeToCss(schemes.dark)}\n}\n`,
    [schemes],
  );

  React.useLayoutEffect(() => {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = css;
    if (persist) {
      try {
        // Cache validated role values for the pre-hydration boot script as well.
        localStorage.setItem(storageKey, JSON.stringify({ ...theme, colors: schemes }));
      } catch {
        // Storage may be full or blocked; the in-memory theme still works.
      }
    }
  }, [css, persist, storageKey, theme, schemes]);

  React.useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = theme.motion;
    root.style.setProperty("--md-sys-shape-scale", String(theme.shapeScale));
  }, [theme.motion, theme.shapeScale]);

  React.useEffect(() => {
    if (!persist) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      setThemeState(loadTheme(storageKey, defaults));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [defaults, persist, storageKey]);

  const updateTheme = React.useCallback(
    (patch: Partial<M3Theme>) =>
      setThemeState((prev) => {
        return parseTheme({ ...prev, ...patch }, prev);
      }),
    [],
  );

  const setSeedColor = React.useCallback((hex: string, patch?: Partial<M3Theme>) => {
    if (!isHexColor(hex)) return;
    setThemeState((prev) => {
      const variant =
        prev.variant === "baseline" || prev.variant === "image" ? "tonalSpot" : prev.variant;
      const next = { ...prev, source: { primary: hex }, variant, ...patch };
      return parseTheme(next, prev);
    });
  }, []);

  const resetTheme = React.useCallback(() => {
    if (persist) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // The in-memory reset still works when storage is blocked.
      }
    }
    setThemeState(defaults);
  }, [storageKey, persist, defaults]);

  const value = React.useMemo(
    () => ({ theme, updateTheme, setSeedColor, resetTheme, css }),
    [theme, updateTheme, setSeedColor, resetTheme, css],
  );

  return <M3ThemeContext.Provider value={value}>{children}</M3ThemeContext.Provider>;
}

export function useM3Theme() {
  const ctx = React.useContext(M3ThemeContext);
  if (!ctx) throw new Error("useM3Theme must be used within an M3ThemeProvider");
  return ctx;
}
