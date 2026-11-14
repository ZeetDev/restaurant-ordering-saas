import { cn } from "@workspace/ui/lib/m3e/cn";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

const surfaceVariants = cva("text-card-foreground", {
  variants: {
    variant: {
      default:
        "rounded-card border border-border bg-card shadow-[0_12px_30px_color-mix(in_srgb,var(--foreground)_6%,transparent)]",
      flat: "rounded-card border border-border bg-card",
      soft: "rounded-card bg-muted",
      inset: "rounded-inset bg-background",
    },
    padding: {
      none: "",
      sm: "p-4",
      default: "p-5 sm:p-6",
      lg: "p-6 sm:p-8",
    },
  },
  defaultVariants: {
    variant: "default",
    padding: "default",
  },
});

type SurfaceProps = ComponentProps<"div"> & VariantProps<typeof surfaceVariants>;

function Surface({ className, padding, variant, ...props }: SurfaceProps) {
  return (
    <div
      {...props}
      data-slot="surface"
      className={cn(surfaceVariants({ padding, variant }), className)}
    />
  );
}

export { Surface, type SurfaceProps, surfaceVariants };
