"use client";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";
import { controlHeights, controlLabels, controlSquares } from "../../lib/m3e/control-sizes";

import { Ripple } from "./ripple";

/*
 * M3 Expressive button.
 *
 * Icon sizes (icon-*) also take width="narrow" | "wide" (M3E icon button widths).
 *
 * Each size sets three corner radii as CSS variables:
 *   --btn-r          resting corner (round = half the height, square = size-specific)
 *   --btn-r-pressed  corner while pressed (the M3E shape morph)
 *   --btn-r-selected corner of a selected toggle (round ↔ square swap)
 */
const buttonVariants = cva(
  "group/button state-layer relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-(--btn-r) border-(length:--border-width-control) border-transparent whitespace-nowrap focus-ring transition-shape outline-none select-none aria-invalid:border-control-outline-error data-press:rounded-(--btn-r-pressed) button-disabled:pointer-events-none button-disabled:cursor-default button-disabled:border-transparent! button-disabled:bg-on-surface/10! button-disabled:text-control-text-disabled! button-disabled:shadow-none! [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>*:not([data-slot=ripple])]:relative [&>*:not([data-slot=ripple])]:z-1",
  {
    variants: {
      variant: {
        /* M3 names */
        filled: "bg-primary text-on-primary hover:shadow-elevation-1 data-press:shadow-none",
        tonal:
          "bg-secondary-container text-on-secondary-container hover:shadow-elevation-1 data-press:shadow-none",
        elevated:
          "bg-surface-container-low text-primary shadow-elevation-1 hover:shadow-elevation-2 data-press:shadow-elevation-1",
        outlined:
          "border-outline-variant bg-transparent text-on-surface-variant button-disabled:border-control-outline-disabled!",
        text: "bg-transparent text-primary button-disabled:bg-transparent!",
        /* shadcn names */
        default: "bg-primary text-on-primary hover:shadow-elevation-1 data-press:shadow-none",
        secondary:
          "bg-secondary-container text-on-secondary-container hover:shadow-elevation-1 data-press:shadow-none",
        tertiary:
          "bg-tertiary-container text-on-tertiary-container hover:shadow-elevation-1 data-press:shadow-none",
        outline:
          "border-outline-variant bg-transparent text-on-surface-variant aria-expanded:bg-on-surface-variant/8 button-disabled:border-control-outline-disabled!",
        ghost:
          "bg-transparent text-on-surface-variant aria-expanded:bg-on-surface-variant/8 button-disabled:bg-transparent!",
        destructive: "bg-error text-on-error hover:shadow-elevation-1 data-press:shadow-none",
        link: "bg-transparent text-primary underline-offset-4 before:hidden hover:underline button-disabled:bg-transparent!",
      },
      size: {
        xs: `${controlHeights.xs} ${controlLabels.xs} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        sm: `${controlHeights.sm} ${controlLabels.sm} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        md: `${controlHeights.md} ${controlLabels.md} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        lg: `${controlHeights.lg} ${controlLabels.lg} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        default: `${controlHeights.default} ${controlLabels.default} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        xl: `${controlHeights.lg} ${controlLabels.lg} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)]`,
        "icon-xs": `${controlSquares.xs} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-compact`,
        "icon-sm": `${controlSquares.sm} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-compact`,
        "icon-md": `${controlSquares.md} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
        "icon-lg": `${controlSquares.lg} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
        icon: `${controlSquares.default} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
        "icon-xl": `${controlSquares.lg} [--btn-h2:calc(var(--control-height)/2)] [--btn-r-pressed:var(--radius-sm)] [--btn-r-square:var(--radius-md)] [--btn-r:var(--btn-h2)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
      },
      shape: {
        round: "",
        square: "[--btn-r:var(--btn-r-square)]",
      },
      /* icon buttons: M3E offers three widths at every size */
      width: {
        default: "",
        narrow: "",
        wide: "",
      },
    },
    compoundVariants: [
      { size: "icon-xs", width: "narrow", className: "w-control-xs!" },
      {
        size: ["icon-sm", "icon-md", "icon-lg", "icon", "icon-xl"],
        width: "narrow",
        className: "w-[calc(var(--control-height)-var(--spacing-control-icon-gap))]!",
      },
      {
        size: ["icon-xs", "icon-sm", "icon-md", "icon-lg", "icon", "icon-xl"],
        width: "wide",
        className: "w-[calc(var(--control-height)+var(--spacing-control-icon-gap))]!",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "round",
      width: "default",
    },
  },
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    disableRipple?: boolean;
  };

function Button({
  className,
  variant = "default",
  size = "default",
  shape = "round",
  width = "default",
  disableRipple,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, shape, width, className }))}
      {...props}
    >
      <Ripple disabled={disableRipple || variant === "link"} />
      {children}
    </ButtonPrimitive>
  );
}

export { Button, buttonVariants };
export type { ButtonProps };
