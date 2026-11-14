"use client";

import { useSyncExternalStore } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";
import { Field, FieldDescription, FieldLabel } from "@workspace/ui/components/m3e/field";
import { useTheme } from "next-themes";

import { colorThemes } from "@/components/theme/color-themes";
import { useColorTheme } from "@/components/theme-provider";

const modes = [
  { id: "system", name: "System" },
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
] as const;
const subscribe = () => () => {},
  hydrated = () => true,
  server = () => false;
export function ThemeCustomizer() {
  const mounted = useSyncExternalStore(subscribe, hydrated, server),
    { theme, setTheme } = useTheme(),
    { colorTheme, setColorTheme } = useColorTheme();
  return (
    <section aria-labelledby="theme-title">
      <h2 id="theme-title" className="text-headline-small">
        Material theme
      </h2>
      <Field>
        <FieldLabel>Appearance</FieldLabel>
        <ButtonGroup>
          {modes.map((mode) => (
            <Button
              key={mode.id}
              variant={mounted && theme === mode.id ? "filled" : "tonal"}
              aria-pressed={mounted && theme === mode.id}
              onClick={() => setTheme(mode.id)}
            >
              {mode.name}
            </Button>
          ))}
        </ButtonGroup>
      </Field>
      <Field>
        <FieldLabel>Color scheme</FieldLabel>
        <FieldDescription>Each seed generates Material light and dark colors.</FieldDescription>
        <div className="flex flex-wrap">
          {colorThemes.map((option) => (
            <Button
              key={option.id}
              variant={colorTheme === option.id ? "filled" : "tonal"}
              aria-pressed={colorTheme === option.id}
              onClick={() => setColorTheme(option.id)}
            >
              {option.name}
            </Button>
          ))}
        </div>
      </Field>
    </section>
  );
}
