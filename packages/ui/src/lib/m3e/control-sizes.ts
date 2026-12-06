/** Shared native control sizes. `default` always resolves to `md`. */
export type ControlSize = "xs" | "sm" | "md" | "lg" | "default";

export const controlHeights = {
  xs: "h-control-xs [--control-height:var(--spacing-control-xs)]",
  sm: "h-control-sm [--control-height:var(--spacing-control-sm)]",
  md: "h-control-md [--control-height:var(--spacing-control-md)]",
  lg: "h-control-lg [--control-height:var(--spacing-control-lg)]",
  default: "h-control-md [--control-height:var(--spacing-control-md)]",
} as const;

export const controlSquares = {
  xs: "size-control-xs [--control-height:var(--spacing-control-xs)]",
  sm: "size-control-sm [--control-height:var(--spacing-control-sm)]",
  md: "size-control-md [--control-height:var(--spacing-control-md)]",
  lg: "size-control-lg [--control-height:var(--spacing-control-lg)]",
  default: "size-control-md [--control-height:var(--spacing-control-md)]",
} as const;

/** Content rows use minimums so wrapped text remains readable. */
export const controlMinimums = {
  xs: "min-h-control-xs",
  sm: "min-h-control-sm",
  md: "min-h-control-md",
  lg: "min-h-control-lg",
  default: "min-h-control-md",
} as const;

export const controlLabels = {
  xs: "gap-control-icon-gap px-control-padding-inline-compact text-control-label [&_svg:not([class*='size-'])]:size-control-icon-compact",
  sm: "gap-control-icon-gap px-control-padding-inline-compact text-control-label [&_svg:not([class*='size-'])]:size-control-icon-compact",
  md: "gap-control-icon-gap px-control-padding-inline-standard text-control-label [&_svg:not([class*='size-'])]:size-control-icon-standard",
  lg: "gap-control-icon-gap px-control-padding-inline-wide text-control-label-large [&_svg:not([class*='size-'])]:size-control-icon-standard",
  default:
    "gap-control-icon-gap px-control-padding-inline-standard text-control-label [&_svg:not([class*='size-'])]:size-control-icon-standard",
} as const;

export const controlValues = {
  xs: "px-control-padding-inline-compact py-0 text-control-value-compact",
  sm: "px-control-padding-inline-compact py-control-padding-block-compact text-control-value-compact",
  md: "px-control-padding-inline-standard py-control-padding-block-standard text-control-value",
  lg: "px-control-padding-inline-standard py-control-padding-block-standard text-control-value",
  default:
    "px-control-padding-inline-standard py-control-padding-block-standard text-control-value",
} as const;
