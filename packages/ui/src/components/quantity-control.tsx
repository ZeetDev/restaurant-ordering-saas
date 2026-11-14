"use client";

import { Button } from "@workspace/ui/components/button";
import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import { cn } from "@workspace/ui/lib/m3e/cn";

type QuantityControlProps = {
  value: number;
  onValueChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const quantitySizes = {
  xs: {
    button: "icon-xs",
    buttonClass: "size-[calc(var(--height-xs)-var(--spacing))]",
    wrapper: "gap-x-2 p-1",
    value: "text-(length:--font-size-xs)",
  },
  sm: {
    button: "icon-xs",
    buttonClass: "",
    wrapper: "gap-x-2 p-1",
    value: "text-(length:--font-size-sm)",
  },
  md: {
    button: "icon-sm",
    buttonClass: "",
    wrapper: "gap-x-2 p-1",
    value: "text-(length:--font-size-md)",
  },
  lg: {
    button: "icon-lg",
    buttonClass: "",
    wrapper: "gap-x-3 p-2",
    value: "text-(length:--font-size-xl)",
  },
} as const;

// Extend compact buttons' hit areas without enlarging their visible circles.
const actionTarget =
  "after:absolute after:top-1/2 after:left-1/2 after:size-(--height-sm) after:-translate-1/2 after:content-['']";

function QuantityControl({
  value,
  onValueChange,
  label,
  min = 0,
  max = Infinity,
  disabled = false,
  size = "sm",
  className,
}: QuantityControlProps) {
  const sizing = quantitySizes[size];
  return (
    <div
      data-slot="quantity-control"
      data-size={size}
      role="group"
      aria-label={`${label} quantity`}
      className={cn(
        "inline-grid w-max shrink-0 grid-cols-[auto_max-content_auto] items-center rounded-control bg-muted text-foreground",
        sizing.wrapper,
        className,
      )}
    >
      <Button
        aria-label={`Remove one ${label}`}
        className={cn(
          "bg-background text-foreground hover:bg-foreground hover:text-background disabled:opacity-70",
          actionTarget,
          sizing.buttonClass,
        )}
        disabled={disabled || value <= min}
        onClick={() => onValueChange(Math.max(min, value - 1))}
        size={sizing.button}
        type="button"
        variant="ghost"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M5 12h14" />
        </svg>
      </Button>
      <output
        aria-label={`${label} quantity`}
        className={cn(
          "min-w-[1ch] text-center font-bold whitespace-nowrap tabular-nums",
          sizing.value,
        )}
      >
        <span className="sr-only">{value}</span>
        <span aria-hidden="true" className="inline-block align-middle">
          <SlidingNumber value={value} />
        </span>
      </output>
      <Button
        aria-label={`Add one ${label}`}
        className={cn("shadow-none", actionTarget, sizing.buttonClass)}
        disabled={disabled || value >= max}
        onClick={() => onValueChange(Math.min(max, value + 1))}
        size={sizing.button}
        type="button"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M5 12h14M12 5v14" />
        </svg>
      </Button>
    </div>
  );
}

export { QuantityControl, type QuantityControlProps };
