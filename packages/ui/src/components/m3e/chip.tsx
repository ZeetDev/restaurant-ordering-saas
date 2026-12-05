"use client";

import * as React from "react";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";

import { Icon } from "./icon";
import { Ripple } from "./ripple";

/*
 * M3 chips (Compose AssistChip / FilterChip / InputChip / SuggestionChip
 * tokens): 32dp, small (8dp) corners, label large, 18dp icons; the
 * expressive 40dp and 56dp sizes widen the padding and icon with them.
 *   flat:     1dp outline-variant outline
 *   elevated: surface-container-low, elevation 1
 *   selected: secondary-container, no outline
 */
const chipVariants = cva(
  "group/chip state-layer relative inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-control-icon-gap overflow-hidden rounded-sm px-control-padding-inline-standard text-control-label whitespace-nowrap text-on-surface-variant focus-ring transition-shape outline-none select-none disabled:pointer-events-none disabled:opacity-38 has-data-[slot=chip-leading]:pl-2 has-data-[slot=chip-trailing]:pr-2 **:data-[slot=chip-leading]:text-primary [&>*:not([data-slot=ripple])]:relative",
  {
    variants: {
      variant: {
        flat: "border-(length:--border-width-control) border-outline-variant",
        elevated: "bg-surface-container-low shadow-elevation-1",
      },
      size: {
        default: "",
        md: "h-control-compact px-5 has-data-[slot=chip-leading]:pl-control-padding-inline-compact has-data-[slot=chip-trailing]:pr-control-padding-inline-compact",
        lg: "h-control-standard px-control-padding-inline-wide text-control-label-large has-data-[slot=chip-leading]:pl-control-padding-inline-standard has-data-[slot=chip-trailing]:pr-control-padding-inline-standard",
      },
    },
    defaultVariants: { variant: "flat", size: "default" },
  },
);

const SELECTED =
  "data-pressed:border-transparent data-pressed:bg-secondary-container data-pressed:text-on-secondary-container data-pressed:[&_[data-slot=chip-leading]]:text-on-secondary-container";

type ChipBaseProps = VariantProps<typeof chipVariants> & {
  /** leading icon (Material Symbols name or a node) */
  icon?: React.ReactNode;
};

/** icons step up with the height: 18dp at 32, 20 at 40, 24 at 56 */
const chipIconClasses = {
  default: "size-[18px]",
  md: "size-control-icon-compact",
  lg: "size-control-icon-standard",
} as const;

const iconClassOf = (size: ChipBaseProps["size"]) => chipIconClasses[size ?? "default"];

function leading(icon: React.ReactNode, size: ChipBaseProps["size"]) {
  if (!icon) return null;
  return (
    <span data-slot="chip-leading" className="inline-flex">
      {typeof icon === "string" ? <Icon name={icon} className={iconClassOf(size)} /> : icon}
    </span>
  );
}

/** Assist / suggestion chip: a small action. */
function Chip({
  className,
  variant,
  size,
  icon,
  children,
  ...props
}: ButtonPrimitive.Props & ChipBaseProps) {
  return (
    <ButtonPrimitive
      data-slot="chip"
      className={cn(chipVariants({ variant, size }), "text-on-surface", className)}
      {...props}
    >
      <Ripple />
      {leading(icon, size)}
      {children}
    </ButtonPrimitive>
  );
}

/** Filter chip: toggles; shows a check while selected. */
function FilterChip({
  className,
  variant,
  size,
  icon,
  children,
  ...props
}: TogglePrimitive.Props & ChipBaseProps) {
  return (
    <TogglePrimitive
      data-slot="filter-chip"
      className={cn(chipVariants({ variant, size }), SELECTED, "group", className)}
      {...props}
    >
      <Ripple />
      <span
        data-slot="chip-leading"
        className={cn(
          "inline-grid items-center transition-[grid-template-columns] motion-spatial-fast",
          icon ? "grid-cols-[1fr]" : "grid-cols-[0fr] group-data-pressed:grid-cols-[1fr]",
        )}
      >
        <span className="flex overflow-hidden">
          <span className="hidden group-data-pressed:flex">
            <Icon name="check" className={iconClassOf(size)} />
          </span>
          <span className="flex group-data-pressed:hidden">
            {typeof icon === "string" ? <Icon name={icon} className={iconClassOf(size)} /> : icon}
          </span>
        </span>
      </span>
      {children}
    </TogglePrimitive>
  );
}

/** Input chip: a piece of user input, with an optional remove button. */
function InputChip({
  className,
  variant,
  size,
  icon,
  children,
  onRemove,
  removeLabel = "Remove",
  ...props
}: React.ComponentProps<"span"> & ChipBaseProps & { onRemove?: () => void; removeLabel?: string }) {
  return (
    <span
      data-slot="input-chip"
      className={cn(chipVariants({ variant, size }), "cursor-default before:hidden", className)}
      {...props}
    >
      {leading(icon, size)}
      {children}
      {onRemove && (
        <button
          type="button"
          data-slot="chip-trailing"
          aria-label={removeLabel}
          onClick={onRemove}
          className="state-layer relative -mr-1 inline-grid size-control-icon-standard cursor-pointer place-items-center rounded-control-round focus-ring"
        >
          <Icon name="close" className={iconClassOf(size)} />
        </button>
      )}
    </span>
  );
}

export { Chip, chipVariants, FilterChip, InputChip };
