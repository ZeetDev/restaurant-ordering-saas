"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import { FilterChip } from "@workspace/ui/components/m3e/chip";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Typography } from "@workspace/ui/components/m3e/typography";

import { readPreviewImage } from "@/lib/admin-image";
import type { RestaurantBranding } from "@/lib/onboarding-business-details";

import { themeColors } from "@/data/static/theme-options";

type Logo = RestaurantBranding["fullLogo"];

function suggestedLogoColors({ fullLogo, iconLogo, color: selected }: RestaurantBranding) {
  const colors: string[] = [];
  for (const color of [...(fullLogo?.colors ?? []), ...(iconLogo?.colors ?? [])]) {
    const rgb = Number.parseInt(color.slice(1), 16);
    // Allow one quantization step per channel for the same color in different rasters.
    const match = colors.findIndex((existing) => {
      const other = Number.parseInt(existing.slice(1), 16);
      return [16, 8, 0].every(
        (shift) => Math.abs(((rgb >> shift) & 255) - ((other >> shift) & 255)) <= 8,
      );
    });
    if (match === -1) colors.push(color);
    else if (
      color === selected ||
      (colors[match] !== selected && themeColors.some(([, preset]) => preset === color))
    )
      colors[match] = color;
  }
  return colors;
}

function LogoUploadField({
  id,
  label,
  logo,
  busy,
  onBusyChange,
  onChange,
}: {
  id: string;
  label: string;
  logo: Logo;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (logo: Logo) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const { feedback } = useHaptics();

  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );

  async function upload(file: File) {
    const current = ++request.current;
    setError("");
    setReading(true);
    onBusyChange(true);
    try {
      const image = await readPreviewImage(file, true, 512);
      const swatches = await import("@workspace/ui/lib/m3e/vibrant")
        .then(({ extractSwatches }) => extractSwatches(image))
        .catch(() => []);
      if (request.current !== current) return;
      // Ignore trace colors introduced by antialiasing and compression.
      const dominantPopulation = Math.max(0, ...swatches.map(({ population }) => population));
      const colors = [
        ...new Set(
          swatches
            .filter(({ population }) => population > dominantPopulation * 0.05)
            .sort((a, b) => b.population - a.population)
            .map(({ hex }) => hex),
        ),
      ];
      onChange({ image, colors });
      feedback("success");
    } catch (cause) {
      if (request.current !== current) return;
      setError(
        cause instanceof Error && cause.name === "Error"
          ? cause.message
          : "This logo couldn’t be opened. Try another image.",
      );
      feedback("error");
    } finally {
      if (request.current === current) {
        setReading(false);
        onBusyChange(false);
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) uploadButton.current?.focus();
        });
      }
    }
  }

  return (
    <section className="space-y-2" aria-labelledby={`${id}-label`}>
      <Typography as="h2" variant="S2" id={`${id}-label`}>
        {label}
      </Typography>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          aria-label={`${label} file`}
          disabled={busy}
          hidden
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
        {logo && (
          <div className="grid size-12 shrink-0 place-items-center rounded-lg bg-surface-container">
            <Image
              src={logo.image}
              width={40}
              height={40}
              unoptimized
              alt={`Uploaded ${label.toLowerCase()}`}
              className="size-10 object-contain"
            />
          </div>
        )}
        <Button
          ref={uploadButton}
          type="button"
          variant="outlined"
          disabled={busy}
          onClick={() => {
            feedback("tap");
            input.current?.click();
          }}
          aria-busy={reading}
          aria-describedby={error ? `${id}-error` : "branding-logo-help"}
        >
          <Icon name="upload" aria-hidden="true" />
          {reading ? "Reading logo…" : `${logo ? "Replace" : "Upload"} ${label.toLowerCase()}`}
        </Button>
        {logo && (
          <Button
            type="button"
            variant="text"
            aria-label={`Remove ${label.toLowerCase()}`}
            disabled={busy}
            onClick={() => {
              onChange(null);
              setError("");
              feedback("selection");
              uploadButton.current?.focus();
            }}
          >
            Remove
          </Button>
        )}
      </div>
      {error && (
        <Typography variant="B2" tone="error" role="alert" id={`${id}-error`}>
          {error}
        </Typography>
      )}
    </section>
  );
}

export function RestaurantBrandingFields({
  value,
  restaurantName,
  busy,
  onBusyChange,
  onChange,
}: {
  value: RestaurantBranding;
  restaurantName: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (value: RestaurantBranding) => void;
}) {
  const { feedback } = useHaptics();
  const previewLogo = value.fullLogo ?? value.iconLogo;
  const suggested = suggestedLogoColors(value);
  const presets = themeColors.filter(([, color]) => !suggested.includes(color));
  const hasSelectedColor =
    suggested.includes(value.color) || presets.some(([, color]) => color === value.color);

  function colorChip(label: string, color: string) {
    return (
      <FilterChip
        key={color}
        type="button"
        disabled={busy}
        pressed={value.color === color}
        onPressedChange={(pressed) => {
          if (!pressed) return;
          onChange({ ...value, color });
          feedback("selection");
        }}
      >
        <span
          className="size-4 shrink-0 rounded-full border border-outline"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        {label}
      </FilterChip>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <LogoUploadField
            id="branding-full-logo"
            label="Full logo"
            logo={value.fullLogo}
            busy={busy}
            onBusyChange={onBusyChange}
            onChange={(fullLogo) =>
              onChange({ ...value, fullLogo, reviewed: value.reviewed && !!fullLogo })
            }
          />
          <LogoUploadField
            id="branding-icon-logo"
            label="Icon logo"
            logo={value.iconLogo}
            busy={busy}
            onBusyChange={onBusyChange}
            onChange={(iconLogo) =>
              onChange({ ...value, iconLogo, reviewed: value.reviewed && !!iconLogo })
            }
          />
          <Typography variant="Caption" tone="muted" id="branding-logo-help">
            PNG, JPG, WebP or SVG, up to 5 MB each.
          </Typography>
        </div>
        <section
          aria-labelledby="branding-preview-heading"
          className="overflow-hidden rounded-2xl border border-outline-variant"
        >
          <Typography
            as="h2"
            variant="S3"
            id="branding-preview-heading"
            className="bg-primary-container px-5 py-3 text-on-primary-container"
          >
            Guest menu preview
          </Typography>
          <div className="flex min-h-32 items-center gap-4 p-5">
            {previewLogo ? (
              <Image
                src={previewLogo.image}
                unoptimized
                width={value.fullLogo ? 224 : 56}
                height={value.fullLogo ? 88 : 56}
                alt={value.fullLogo ? `${restaurantName || "Restaurant"} logo` : ""}
                className={
                  value.fullLogo
                    ? "h-22 w-56 max-w-full object-contain object-left"
                    : "size-14 shrink-0 object-contain"
                }
              />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-on-primary">
                <Icon name="storefront" aria-hidden="true" />
              </span>
            )}
            {!value.fullLogo && (
              <Typography variant="S1" className="min-w-0 wrap-anywhere">
                {restaurantName || "Your restaurant"}
              </Typography>
            )}
          </div>
        </section>
      </div>
      <section
        className="space-y-4 border-t border-outline-variant pt-6"
        aria-labelledby="branding-color-heading"
      >
        <Typography as="h2" variant="S1" id="branding-color-heading">
          Theme color
        </Typography>
        {previewLogo && (
          <div className="space-y-2" aria-live="polite">
            <Typography as="h3" variant="S3">
              From your logos
            </Typography>
            {suggested.length ? (
              <div className="flex flex-wrap gap-2">
                {suggested.map((color) =>
                  colorChip(
                    themeColors.find(([, preset]) => preset === color)?.[0] ?? color,
                    color,
                  ),
                )}
              </div>
            ) : (
              <Typography variant="B2" tone="muted">
                No colors found. Choose a preset below.
              </Typography>
            )}
          </div>
        )}
        {!!presets.length && (
          <div className="space-y-2">
            <Typography as="h3" variant="S3">
              Presets
            </Typography>
            <div className="flex flex-wrap gap-2">
              {presets.map(([name, color]) => colorChip(name, color))}
            </div>
          </div>
        )}
        {!hasSelectedColor && colorChip(`Current color (${value.color})`, value.color)}
      </section>
    </div>
  );
}
