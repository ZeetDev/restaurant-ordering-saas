import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type { ReactNode } from "react";

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-(length:--font-size-md) font-(weight:--font-weight-md) whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:translate-y-0 disabled:opacity-50 aria-busy:cursor-wait aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_14%,transparent)] hover:bg-restaurant-hover",
        ink: "bg-foreground text-background shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_18%,transparent)] hover:bg-foreground/88",
        outline:
          "border-border bg-card text-card-foreground hover:border-foreground/20 hover:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_7%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "text-foreground hover:bg-muted aria-expanded:bg-muted aria-expanded:text-foreground",
        destructive:
          "border-restaurant-error/20 bg-restaurant-error/16 text-restaurant-error shadow-[0_1px_2px_color-mix(in_srgb,var(--restaurant-color-error)_12%,transparent)] backdrop-blur-sm hover:border-restaurant-error/30 hover:bg-restaurant-error/24 focus-visible:ring-restaurant-error",
        link: "border-0 text-primary underline-offset-4 hover:text-restaurant-hover hover:underline focus-visible:ring-offset-4",
      },
      size: {
        default:
          "h-(--height-md) gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        xs: "h-(--height-xs) gap-1.5 px-4 text-(length:--font-size-xs) font-(weight:--font-weight-xs) has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        sm: "h-(--height-sm) gap-1.5 px-4 text-(length:--font-size-sm) font-(weight:--font-weight-sm) has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        lg: "h-(--height-lg) gap-2 px-5 text-(length:--font-size-lg) font-(weight:--font-weight-lg) has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4 [&_svg:not([class*='size-'])]:size-4.5",
        xl: "h-(--height-xl) gap-2.5 px-6 text-(length:--font-size-xl) font-(weight:--font-weight-xl) has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5 [&_svg:not([class*='size-'])]:size-5",
        icon: "size-(--height-md)",
        "icon-xs": "size-(--height-xs) text-(length:--font-size-xs) font-(weight:--font-weight-xs)",
        "icon-sm": "size-(--height-sm) text-(length:--font-size-sm) font-(weight:--font-weight-sm)",
        "icon-lg":
          "size-(--height-lg) text-(length:--font-size-lg) font-(weight:--font-weight-lg) [&_svg:not([class*='size-'])]:size-4.5",
        "icon-xl":
          "size-(--height-xl) text-(length:--font-size-xl) font-(weight:--font-weight-xl) [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    isLoading?: boolean;
    loadingText?: ReactNode;
  };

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
  const isIconOnly = typeof size === "string" && size.startsWith("icon");

  return (
    <ButtonPrimitive
      {...props}
      data-slot="button"
      aria-busy={isLoading || props["aria-busy"] || undefined}
      disabled={disabled || isLoading}
      className={cn(buttonVariants({ variant, size, className }))}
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
            {isIconOnly ? <span className="sr-only">{loadingText}</span> : loadingText}
          </span>
        </span>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

export { Button, type ButtonProps, buttonVariants };
