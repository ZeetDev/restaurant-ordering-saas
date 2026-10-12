import { createElement, type HTMLAttributes } from "react";

import { cva, type VariantProps } from "class-variance-authority";

const textVariants = cva("font-sans", {
  variants: {
    variant: {
      display: "text-display tracking-[-0.035em]",
      title: "text-title tracking-tight",
      heading: "text-heading tracking-[-0.015em]",
      body: "text-body",
      label: "text-label",
      caption: "text-caption",
    },
    tone: {
      default: "text-foreground",
      muted: "text-muted-foreground",
      brand: "text-primary",
      success: "text-restaurant-success-ink",
      warning: "text-restaurant-warning-ink",
      error: "text-restaurant-error-ink",
      info: "text-restaurant-info",
      inherit: "text-inherit",
    },
    weight: {
      regular: "font-normal",
      medium: "font-medium",
      semibold: "font-semibold",
      bold: "font-bold",
    },
    align: {
      start: "text-left",
      center: "text-center",
      end: "text-right",
    },
    measure: {
      none: "max-w-none",
      compact: "w-full max-w-[45ch]",
      readable: "w-full max-w-[70ch]",
    },
    numeric: {
      true: "tabular-nums",
    },
    balance: {
      true: "text-balance",
    },
    truncate: {
      true: "truncate",
    },
  },
  defaultVariants: {
    variant: "body",
    tone: "default",
    align: "start",
    measure: "none",
  },
});

const defaultWeight = {
  display: "bold",
  title: "bold",
  heading: "bold",
  body: "regular",
  label: "semibold",
  caption: "regular",
} as const;

type TextElement =
  "p" | "span" | "div" | "dt" | "dd" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "strong" | "em";

type TextProps = HTMLAttributes<HTMLElement> &
  VariantProps<typeof textVariants> & {
    as?: TextElement;
    "data-slot"?: string;
  };

function Text({
  align,
  as = "p",
  balance,
  className,
  "data-slot": dataSlot = "text",
  measure,
  numeric,
  tone,
  truncate,
  variant,
  weight,
  ...props
}: TextProps) {
  const resolvedVariant = variant ?? "body";

  return createElement(as, {
    ...props,
    "data-slot": dataSlot,
    className: [
      textVariants({
        align,
        balance,
        measure,
        numeric,
        tone,
        truncate,
        variant: resolvedVariant,
        weight: weight ?? defaultWeight[resolvedVariant],
      }),
      className,
    ]
      .filter(Boolean)
      .join(" "),
  });
}

type DescriptionProps = Omit<TextProps, "variant"> & {
  size?: "body" | "caption";
};

function Description({
  as = "p",
  measure = "readable",
  size = "body",
  tone = "muted",
  ...props
}: DescriptionProps) {
  return createElement(Text, {
    ...props,
    as,
    "data-slot": "description",
    measure,
    tone,
    variant: size,
  });
}

export { Description, type DescriptionProps, Text, type TextProps, textVariants };
