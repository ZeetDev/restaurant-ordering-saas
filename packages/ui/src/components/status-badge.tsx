import { cn } from "@workspace/ui/lib/m3e/cn";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

const statusBadgeVariants = cva(
  "inline-flex min-h-7 items-center gap-2 rounded-full px-3 text-xs font-semibold whitespace-nowrap",
  {
    variants: {
      tone: {
        neutral: "bg-muted text-muted-foreground",
        brand: "bg-restaurant-soft text-primary",
        info: "bg-restaurant-info-soft text-restaurant-info",
        success: "bg-restaurant-success-soft text-restaurant-success-ink",
        warning: "bg-restaurant-warning-soft text-restaurant-warning-ink",
        error: "bg-restaurant-error-soft text-restaurant-error-ink",
      },
    },
    defaultVariants: {
      tone: "neutral",
    },
  },
);

type StatusBadgeProps = ComponentProps<"span"> &
  VariantProps<typeof statusBadgeVariants> & {
    icon?: ReactNode;
  };

function StatusBadge({ children, className, icon, tone, ...props }: StatusBadgeProps) {
  return (
    <span
      {...props}
      data-slot="status-badge"
      className={cn(statusBadgeVariants({ tone }), className)}
    >
      {icon ?? <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export { StatusBadge, type StatusBadgeProps, statusBadgeVariants };
