import {
  BASELINE_SEED,
  type ContrastLevel,
  isContrastLevel,
  isOneOf,
  SCHEME_VARIANTS,
  type SchemeSource,
  type SchemeVariant,
  SPEC_VERSIONS,
  type SpecVersion,
} from "./color";

export type MotionScheme = "expressive" | "standard";
export type M3Theme = {
  source: SchemeSource;
  variant: SchemeVariant;
  contrast: ContrastLevel;
  spec: SpecVersion;
  motion: MotionScheme;
  shapeScale: number;
};

export const DEFAULT_M3_THEME: M3Theme = {
  source: { primary: BASELINE_SEED },
  variant: "baseline",
  contrast: "standard",
  spec: "2021",
  motion: "expressive",
  shapeScale: 1,
};

export const isHexColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

/** Only accept known theme values, including optional image palette colors. */
export function parseTheme(value: unknown, fallback: M3Theme = DEFAULT_M3_THEME): M3Theme {
  if (!value || typeof value !== "object") return fallback;
  const t = value as Record<string, unknown>;
  const source = t.source as Record<string, unknown> | undefined;
  return {
    source: isHexColor(source?.primary)
      ? {
          primary: source.primary,
          ...Object.fromEntries(
            ["secondary", "tertiary", "neutral"]
              .filter((key) => isHexColor(source[key]))
              .map((key) => [key, source[key]]),
          ),
        }
      : fallback.source,
    variant: isOneOf(SCHEME_VARIANTS, t.variant) ? t.variant : fallback.variant,
    contrast: isContrastLevel(t.contrast) ? t.contrast : fallback.contrast,
    spec: isOneOf(SPEC_VERSIONS, t.spec) ? t.spec : fallback.spec,
    motion: t.motion === "standard" || t.motion === "expressive" ? t.motion : fallback.motion,
    shapeScale:
      typeof t.shapeScale === "number" && Number.isFinite(t.shapeScale) && t.shapeScale > 0
        ? Math.min(2, t.shapeScale)
        : fallback.shapeScale,
  };
}

export function loadTheme(key: string, fallback: M3Theme): M3Theme {
  try {
    const raw = localStorage.getItem(key);
    return raw ? parseTheme(JSON.parse(raw), fallback) : fallback;
  } catch {
    return fallback;
  }
}
