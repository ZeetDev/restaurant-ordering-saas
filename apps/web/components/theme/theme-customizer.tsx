"use client";

import { useSyncExternalStore } from "react";

import { useTheme } from "next-themes";
import type { CSSProperties } from "react";

import { colorThemes } from "@/components/theme/color-themes";
import { useColorTheme } from "@/components/theme-provider";

const modeOptions = [
  { id: "system", name: "System" },
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
] as const;

const subscribeToHydration = () => () => {};
const getHydrated = () => true;
const getServerHydrated = () => false;

export function ThemeCustomizer() {
  const hydrated = useSyncExternalStore(subscribeToHydration, getHydrated, getServerHydrated);
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { colorTheme, setColorTheme } = useColorTheme();
  const selectedMode = hydrated ? (theme ?? "system") : "system";
  const modeLabel =
    hydrated && selectedMode === "system" && resolvedTheme
      ? `System (${resolvedTheme === "dark" ? "dark" : "light"})`
      : modeOptions.find((option) => option.id === selectedMode)?.name;

  return (
    <section
      aria-labelledby="theme-customizer-title"
      className="mt-10 rounded-lg border border-border bg-card p-5 text-card-foreground sm:p-7"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="theme-customizer-title" className="text-xl font-semibold tracking-[-0.02em]">
            Preview your theme
          </h2>
          <p className="mt-2 max-w-2xl text-sm/6 text-muted-foreground">
            Mode follows your device by default. Your color and mode choices stay saved on this
            device.
          </p>
        </div>
        <p className="text-sm font-medium text-muted-foreground" role="status" aria-live="polite">
          {colorThemes.find((option) => option.id === colorTheme)?.name} · {modeLabel}
        </p>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-12">
        <fieldset>
          <legend className="text-sm font-semibold">Appearance</legend>
          <div className="mt-3 inline-flex rounded-full bg-muted p-1">
            {modeOptions.map((option) => {
              const selected = selectedMode === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTheme(option.id)}
                  className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
                >
                  {option.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Brand color</legend>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-7">
            {colorThemes.map((option) => {
              const selected = colorTheme === option.id;
              const optionStyle = {
                "--theme-option-color": option.primary,
                ...(selected
                  ? {
                      backgroundColor:
                        "color-mix(in srgb, var(--theme-option-color) 14%, var(--background))",
                      borderColor: "var(--theme-option-color)",
                      boxShadow: "inset 0 0 0 1px var(--theme-option-color)",
                    }
                  : {}),
              } as CSSProperties;

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setColorTheme(option.id)}
                  className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-left text-sm font-medium transition-[color,background-color,border-color,box-shadow] duration-200 ease-out hover:border-(--theme-option-color) hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--theme-option-color) xl:px-2 xl:text-[0.8125rem]"
                  style={optionStyle}
                >
                  <span
                    aria-hidden="true"
                    className="size-5 shrink-0 rounded-full border border-black/10"
                    style={{ backgroundColor: option.primary }}
                  />
                  <span>{option.name}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
