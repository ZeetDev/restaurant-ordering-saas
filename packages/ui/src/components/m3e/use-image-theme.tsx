"use client";

import * as React from "react";

import {
  extractSwatches,
  type ImageSwatch,
  type ResolvedImage,
  resolveImage,
  sourceFromSwatches,
  type ThemeImage,
} from "../../lib/m3e/vibrant";

import { useM3Theme } from "./m3-theme-provider";

export type { ImageSwatch, ThemeImage };

/** Upstream M3E image extraction, with latest-selection and cleanup protection. */
export function useImageTheme() {
  const { updateTheme } = useM3Theme();
  const [swatches, setSwatches] = React.useState<ImageSwatch[]>([]);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const current = React.useRef<ResolvedImage | null>(null);
  const request = React.useRef(0);

  React.useEffect(
    () => () => {
      request.current++;
      current.current?.release();
      current.current = null;
    },
    [],
  );

  const clearImage = React.useCallback(() => {
    request.current++;
    current.current?.release();
    current.current = null;
    setPreview(null);
    setSwatches([]);
    setLoading(false);
    setError(null);
  }, []);

  const applySwatches = React.useCallback(
    (found: ImageSwatch[], primary?: string) => {
      const source = sourceFromSwatches(found, primary);
      if (!source) return null;
      updateTheme({ source, variant: "image" });
      return source;
    },
    [updateTheme],
  );

  const applyImage = React.useCallback(
    async (image: ThemeImage) => {
      const id = ++request.current;
      setLoading(true);
      setError(null);
      let resolved: ResolvedImage | null = null;
      try {
        resolved = await resolveImage(image);
        const found = await extractSwatches(resolved.src);
        if (id !== request.current) return null;
        const source = applySwatches(found);
        if (!source) throw new Error("No colors found. Try a different image.");
        current.current?.release();
        current.current = resolved;
        setPreview(resolved.previewUrl);
        setSwatches(found);
        resolved = null;
        return { swatches: found, source };
      } catch {
        if (id === request.current) {
          setError("Couldn’t read colors from this image. Try a JPG, PNG, or WebP image.");
        }
        return null;
      } finally {
        resolved?.release();
        if (id === request.current) setLoading(false);
      }
    },
    [applySwatches],
  );

  const pickSwatch = React.useCallback(
    (hex: string) => applySwatches(swatches, hex),
    [applySwatches, swatches],
  );

  return { applyImage, pickSwatch, swatches, preview, loading, error, clearImage };
}
