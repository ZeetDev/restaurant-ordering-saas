"use client";

import type { ComponentProps, ReactNode } from "react";

import { cn } from "../lib/m3e/cn";

import { Button as M3Button, buttonVariants as m3ButtonVariants } from "./m3e/button";

type ButtonVariant = "default" | "ink" | "outline" | "secondary" | "ghost" | "destructive" | "link";
type ButtonSize =
  "default" | "xs" | "sm" | "lg" | "xl" | "icon" | "icon-xs" | "icon-sm" | "icon-lg" | "icon-xl";
type ButtonProps = Omit<ComponentProps<typeof M3Button>, "variant" | "size" | "className"> & {
  className?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: ReactNode;
};
const sizes: Record<ButtonSize, string> = {
  default: "h-(--height-md) px-6 text-label-large",
  xs: "h-(--height-xs) px-4 text-label-large",
  sm: "h-(--height-sm) px-5 text-label-large",
  lg: "h-(--height-lg) px-6 text-label-large",
  xl: "h-(--height-xl) px-6 text-title-medium",
  icon: "size-(--height-md)",
  "icon-xs": "size-(--height-xs)",
  "icon-sm": "size-(--height-sm)",
  "icon-lg": "size-(--height-lg)",
  "icon-xl": "size-(--height-xl)",
};
function buttonVariants({
  variant = "default",
  size = "default",
  className,
}: {
  variant?: ButtonVariant | null;
  size?: ButtonSize | null;
  className?: string;
} = {}) {
  const baseClasses = m3ButtonVariants({
    variant: variant === "ink" ? "filled" : (variant ?? "default"),
    size: size?.startsWith("icon") ? "icon" : "default",
  });
  const sizeClasses = sizes[size ?? "default"];
  return cn(
    baseClasses,
    sizeClasses,
    "overflow-visible",
    variant === "ink" && "bg-inverse-surface text-inverse-on-surface",
    className,
  );
}
function Button({
  children,
  className,
  disabled,
  isLoading = false,
  loadingText = "Loading",
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <M3Button
      {...props}
      variant={variant === "ink" ? "filled" : variant}
      size={size.startsWith("icon") ? "icon" : "default"}
      disabled={disabled || isLoading}
      aria-busy={isLoading || props["aria-busy"] || undefined}
      className={buttonVariants({ variant, size, className })}
    >
      {isLoading ? (
        <span className="inline-grid items-center justify-items-center">
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 inline-flex items-center gap-[inherit]"
          >
            {children}
          </span>
          <span className="col-start-1 row-start-1 inline-flex items-center justify-center gap-2">
            <span
              aria-hidden="true"
              data-slot="button-spinner"
              className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
            />
            {size.startsWith("icon") ? <span className="sr-only">{loadingText}</span> : loadingText}
          </span>
        </span>
      ) : (
        children
      )}
    </M3Button>
  );
}
export { Button, type ButtonProps, buttonVariants };
