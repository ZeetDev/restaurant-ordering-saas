"use client";

import * as React from "react";

import { M3ThemeProvider, useM3Theme } from "@workspace/ui/components/m3e/m3-theme-provider";
import { MotionConfig } from "motion/react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

import {
  COLOR_THEME_STORAGE_KEY,
  type ColorThemeId,
  DEFAULT_COLOR_THEME,
  isColorThemeId,
  m3ThemeForColor,
} from "@/components/theme/color-themes";

type ColorThemeContextValue = {
  colorTheme: ColorThemeId;
  setColorTheme: (theme: ColorThemeId) => void;
};

const ColorThemeContext = React.createContext<ColorThemeContextValue | null>(null);
const COLOR_THEME_CHANGE_EVENT = "restaurant-color-theme-change";
let volatileColorTheme: ColorThemeId = DEFAULT_COLOR_THEME;

function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      enableColorScheme
      disableTransitionOnChange
      storageKey="restaurant-color-mode"
      {...props}
    >
      <MotionConfig reducedMotion="user">
        <ColorThemeProvider>
          <M3ThemeProvider persist={false}>
            <M3ColorThemeSync />
            <ThemeHotkey />
            {children}
          </M3ThemeProvider>
        </ColorThemeProvider>
      </MotionConfig>
    </NextThemesProvider>
  );
}

function M3ColorThemeSync() {
  const { colorTheme } = useColorTheme();
  const { updateTheme } = useM3Theme();

  React.useLayoutEffect(() => {
    updateTheme(m3ThemeForColor(colorTheme));
  }, [colorTheme, updateTheme]);

  return null;
}

function applyColorTheme(theme: ColorThemeId) {
  document.documentElement.dataset.colorTheme = theme;
}

function readColorTheme(): ColorThemeId {
  try {
    const storedTheme = window.localStorage.getItem(COLOR_THEME_STORAGE_KEY);

    if (isColorThemeId(storedTheme)) {
      volatileColorTheme = storedTheme;
    }
  } catch {
    // Fall back to the in-memory value when storage is unavailable.
  }

  return volatileColorTheme;
}

function subscribeToColorTheme(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== COLOR_THEME_STORAGE_KEY) {
      return;
    }

    volatileColorTheme = isColorThemeId(event.newValue) ? event.newValue : DEFAULT_COLOR_THEME;
    applyColorTheme(volatileColorTheme);
    onChange();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener(COLOR_THEME_CHANGE_EVENT, onChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(COLOR_THEME_CHANGE_EVENT, onChange);
  };
}

function ColorThemeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const colorTheme = React.useSyncExternalStore<ColorThemeId>(
    subscribeToColorTheme,
    readColorTheme,
    () => DEFAULT_COLOR_THEME,
  );

  const setColorTheme = React.useCallback((theme: ColorThemeId) => {
    volatileColorTheme = theme;
    applyColorTheme(theme);

    try {
      window.localStorage.setItem(COLOR_THEME_STORAGE_KEY, theme);
    } catch {
      // The in-memory selection still works when storage is unavailable.
    }

    window.dispatchEvent(new Event(COLOR_THEME_CHANGE_EVENT));
  }, []);

  const value = React.useMemo(() => ({ colorTheme, setColorTheme }), [colorTheme, setColorTheme]);

  return <ColorThemeContext value={value}>{children}</ColorThemeContext>;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function ThemeHotkey() {
  const { resolvedTheme, setTheme } = useTheme();

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key.toLowerCase() !== "d") {
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      setTheme(resolvedTheme === "dark" ? "light" : "dark");
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [resolvedTheme, setTheme]);

  return null;
}

function useColorTheme() {
  const context = React.use(ColorThemeContext);

  if (!context) {
    throw new Error("useColorTheme must be used within ThemeProvider");
  }

  return context;
}

export { ThemeProvider, useColorTheme };
