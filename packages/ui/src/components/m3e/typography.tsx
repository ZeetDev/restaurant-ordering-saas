import type { ComponentPropsWithRef, ElementType } from "react";

import { cn } from "../../lib/m3e/cn";

const variants = {
  Display:
    "font-heading text-display-small-emphasized sm:text-display-medium-emphasized lg:text-display-large-emphasized",
  H1: "font-heading text-headline-medium lg:text-headline-large",
  H2: "font-heading text-headline-small",
  S1: "font-heading text-title-large",
  S2: "font-sans text-title-medium",
  S3: "font-sans text-label-large",
  B1: "font-sans text-body-large",
  B2: "font-sans text-body-medium",
  Caption: "font-sans text-body-small",
  Total: "font-sans text-headline-small-emphasized tabular-nums",
  Code: "font-mono text-body-medium",
} as const;

const tones = {
  default: "",
  muted: "text-on-surface-variant",
  error: "text-error",
  link: "text-primary underline underline-offset-4 focus-ring",
} as const;

export type TypographyVariant = keyof typeof variants;

type TypographyOptions<T extends ElementType> = {
  as?: T;
  variant?: TypographyVariant;
  tone?: keyof typeof tones;
  tabular?: boolean;
  className?: string;
};

export type TypographyProps<T extends ElementType = "p"> = TypographyOptions<T> &
  Omit<ComponentPropsWithRef<NoInfer<T>>, keyof TypographyOptions<T>> &
  (NoInfer<T> extends "a" ? { as: "a"; href: string } : unknown);

/** Choose the HTML element with `as` and the Material type role with `variant`. */
export function Typography<T extends ElementType = "p">({
  as,
  variant = "B1",
  tone = as === "a" ? "link" : "default",
  tabular,
  className,
  ...props
}: TypographyProps<T>) {
  const Element: ElementType = as ?? "p";

  return (
    <Element
      {...props}
      className={cn(variants[variant], tones[tone], tabular && "tabular-nums", className)}
    />
  );
}
