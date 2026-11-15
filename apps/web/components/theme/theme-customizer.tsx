"use client";

import { useId, useRef, useSyncExternalStore } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { ButtonGroup } from "@workspace/ui/components/m3e/button-group";
import { Card, CardContent } from "@workspace/ui/components/m3e/card";
import { Field, FieldLabel } from "@workspace/ui/components/m3e/field";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { useM3Theme } from "@workspace/ui/components/m3e/m3-theme-provider";
import { Switch } from "@workspace/ui/components/m3e/switch";
import { useImageTheme } from "@workspace/ui/components/m3e/use-image-theme";
import { useTheme } from "next-themes";

import { themeColors, themeImages } from "@/data/static/theme-options";

const modes = [
  { id: "system", name: "System" },
  { id: "light", name: "Light" },
  { id: "dark", name: "Dark" },
] as const;
const subscribe = () => () => {};
const hydrated = () => true;
const server = () => false;

export function ThemeCustomizer() {
  const haptics = useHaptics();
  const mounted = useSyncExternalStore(subscribe, hydrated, server);
  const { theme: mode, setTheme: setMode } = useTheme();
  const { theme, setSeedColor, resetTheme } = useM3Theme();
  const { applyImage, pickSwatch, swatches, preview, loading, error, clearImage } = useImageTheme();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const seed = mounted ? theme.source.primary.toUpperCase() : "#6750A4";
  const imageTheme = mounted && theme.variant === "image";

  function chooseColor(hex: string) {
    clearImage();
    setSeedColor(hex);
  }

  function reset() {
    clearImage();
    resetTheme();
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby={`${id}-appearance`} className="space-y-4">
        <div className="space-y-2">
          <h2 id={`${id}-appearance`} className="text-title-large">
            Appearance
          </h2>
          <p className="text-body-medium text-on-surface-variant">
            Use a light or dark theme, or follow your device.
          </p>
        </div>
        <ButtonGroup aria-label="Appearance">
          {modes.map((option) => (
            <Button
              key={option.id}
              variant={mounted && mode === option.id ? "filled" : "outlined"}
              aria-pressed={mounted && mode === option.id}
              onClick={() => setMode(option.id)}
            >
              {option.name}
            </Button>
          ))}
        </ButtonGroup>
      </section>

      <section aria-labelledby={`${id}-haptics`} className="space-y-4">
        <div className="space-y-2">
          <h2 id={`${id}-haptics`} className="text-title-large">
            Haptics
          </h2>
          <p
            id={`${id}-haptics-help`}
            className="max-w-prose text-body-medium text-on-surface-variant"
          >
            Subtle tap feedback on supported phones. On by default, with your preference saved
            across the app.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <label
            className="flex cursor-pointer items-center gap-3 text-body-medium"
            htmlFor={`${id}-haptics-toggle`}
          >
            Haptic feedback
            <Switch
              id={`${id}-haptics-toggle`}
              checked={haptics.enabled}
              onCheckedChange={haptics.setEnabled}
              aria-describedby={`${id}-haptics-help`}
              icons
            />
          </label>
          <Button
            variant="outlined"
            disabled={!haptics.enabled}
            onClick={() => haptics.feedback("tap")}
          >
            Try tap feedback
          </Button>
        </div>
      </section>

      <section aria-labelledby={`${id}-color`} className="space-y-4">
        <div className="space-y-2">
          <h2 id={`${id}-color`} className="text-title-large">
            From a color
          </h2>
          <p className="max-w-prose text-body-medium text-on-surface-variant">
            Choose a seed color to create a complete light and dark palette for the entire app.
          </p>
        </div>
        <Card variant="outlined">
          <CardContent className="space-y-6">
            <div
              className="flex flex-wrap items-center gap-3"
              role="group"
              aria-label="Seed colors"
            >
              {themeColors.map(([name, hex]) => (
                <Button
                  key={hex}
                  variant={!imageTheme && seed === hex ? "filled" : "outlined"}
                  aria-pressed={!imageTheme && seed === hex}
                  onClick={() => chooseColor(hex)}
                >
                  <span aria-hidden className="size-3 rounded-full" style={{ background: hex }} />
                  {name}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="w-48">
                <Field>
                  <FieldLabel htmlFor={`${id}-custom`}>Custom color · {seed}</FieldLabel>
                  <Input
                    id={`${id}-custom`}
                    type="color"
                    aria-label="Custom seed color"
                    value={seed}
                    onChange={(event) => chooseColor(event.target.value)}
                  />
                </Field>
              </div>
              <Button variant="text" onClick={reset}>
                Reset colors
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby={`${id}-image`} className="space-y-4">
        <div className="space-y-2">
          <h2 id={`${id}-image`} className="text-title-large">
            From an image
          </h2>
          <p className="max-w-prose text-body-medium text-on-surface-variant">
            Try a sample or choose your own image. Its colors become the app’s palette. Your image
            stays in this browser.
          </p>
        </div>
        <Card variant="outlined">
          <CardContent className="space-y-5" aria-busy={loading}>
            <div className="flex flex-wrap items-center gap-4">
              {themeImages.map((sample) => (
                <button
                  key={sample.name}
                  type="button"
                  className="group space-y-2 rounded-md text-label-large text-on-surface-variant focus-ring"
                  aria-label={`Use the ${sample.name} image`}
                  aria-pressed={imageTheme && preview === sample.src}
                  onClick={() => void applyImage(sample.src)}
                >
                  {/* Local SVG data URLs are the upstream palette samples. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={sample.src}
                    alt=""
                    width={128}
                    height={80}
                    className="h-20 w-32 rounded-md object-cover group-aria-pressed:outline-2 group-aria-pressed:outline-offset-2 group-aria-pressed:outline-primary"
                  />
                  <span className="block">{sample.name}</span>
                </button>
              ))}
              <Button variant="tonal" onClick={() => input.current?.click()}>
                <Icon name="upload" />
                Choose an image
              </Button>
              <input
                ref={input}
                type="file"
                accept="image/*"
                aria-label="Choose an image for theme colors"
                className="sr-only"
                tabIndex={-1}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void applyImage(file);
                  event.target.value = "";
                }}
              />
            </div>
            <div
              aria-live="polite"
              role="status"
              className="text-body-medium text-on-surface-variant"
            >
              {loading
                ? "Reading image colors…"
                : imageTheme && swatches.length > 0
                  ? "Image colors applied. Choose a swatch to change the seed."
                  : null}
            </div>
            {error && (
              <p role="alert" className="text-body-medium text-error">
                {error}
              </p>
            )}
            {preview && !themeImages.some((sample) => sample.src === preview) && (
              <figure className="flex items-center gap-3">
                {/* Blob URLs stay local and are released when replaced or unmounted. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="Your selected theme image"
                  width={128}
                  height={80}
                  className="h-20 w-32 rounded-md object-cover"
                />
                <figcaption className="text-body-medium text-on-surface-variant">
                  Your image
                </figcaption>
              </figure>
            )}
            {swatches.length > 0 && (
              <ul className="flex flex-wrap gap-3" aria-label="Swatches found in the image">
                {swatches.map((swatch) => (
                  <li key={swatch.name}>
                    <Button
                      variant={imageTheme && seed === swatch.hex ? "filled" : "outlined"}
                      aria-pressed={imageTheme && seed === swatch.hex}
                      aria-label={`Use ${swatch.name} (${swatch.hex}) as the seed`}
                      disabled={loading}
                      onClick={() => pickSwatch(swatch.hex)}
                    >
                      <span
                        aria-hidden
                        className="size-3 rounded-full"
                        style={{ background: swatch.hex }}
                      />
                      {swatch.name.replace(/([a-z])([A-Z])/g, "$1 $2")}
                      <span>{swatch.hex}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="text" onClick={reset}>
              Reset colors
            </Button>
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby={`${id}-preview`} className="space-y-4">
        <div className="space-y-2">
          <h2 id={`${id}-preview`} className="text-title-large">
            Theme preview
          </h2>
          <p className="text-body-medium text-on-surface-variant">
            Changes apply immediately and are remembered in this browser.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md bg-primary-container p-5 text-on-primary-container">
            <p className="text-title-medium">Primary</p>
            <p className="mt-1 text-body-medium">Actions and selection</p>
          </div>
          <div className="rounded-md bg-secondary-container p-5 text-on-secondary-container">
            <p className="text-title-medium">Secondary</p>
            <p className="mt-1 text-body-medium">Supporting controls</p>
          </div>
          <div className="rounded-md bg-tertiary-container p-5 text-on-tertiary-container">
            <p className="text-title-medium">Tertiary</p>
            <p className="mt-1 text-body-medium">Complementary accents</p>
          </div>
        </div>
      </section>
    </div>
  );
}
