"use client";

import * as React from "react";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";
import { controlHeights, controlLabels, controlSquares } from "../../lib/m3e/control-sizes";

import { Ripple } from "./ripple";

/* M3E FABs use shared control sizes, with native elevation and interaction. */
const fabVariants = cva(
  "group/fab state-layer relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap shadow-elevation-3 focus-ring transition-shape outline-none select-none hover:shadow-elevation-4 disabled:pointer-events-none disabled:bg-on-surface/10 disabled:text-control-text-disabled disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>*:not([data-slot=ripple])]:relative",
  {
    variants: {
      color: {
        "primary-container": "bg-primary-container text-on-primary-container",
        "secondary-container": "bg-secondary-container text-on-secondary-container",
        "tertiary-container": "bg-tertiary-container text-on-tertiary-container",
        primary: "bg-primary text-on-primary",
        secondary: "bg-secondary text-on-secondary",
        tertiary: "bg-tertiary text-on-tertiary",
        surface: "bg-surface-container-high text-primary",
      },
      size: {
        xs: `${controlSquares.xs} rounded-lg [--icon-size:var(--spacing-control-icon-compact)] [&_svg:not([class*='size-'])]:size-control-icon-compact`,
        sm: `${controlSquares.sm} rounded-lg [--icon-size:var(--spacing-control-icon-compact)] [&_svg:not([class*='size-'])]:size-control-icon-compact`,
        md: `${controlSquares.md} rounded-lg [--icon-size:var(--spacing-control-icon-standard)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
        lg: `${controlSquares.lg} rounded-lg [--icon-size:var(--spacing-control-icon-standard)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
        default: `${controlSquares.default} rounded-lg [--icon-size:var(--spacing-control-icon-standard)] [&_svg:not([class*='size-'])]:size-control-icon-standard`,
      },
      lowered: {
        true: "shadow-elevation-1 hover:shadow-elevation-2",
        false: "",
      },
    },
    defaultVariants: {
      color: "primary-container",
      size: "default",
      lowered: false,
    },
  },
);

const extendedFabSizes = {
  xs: `${controlHeights.xs} ${controlLabels.xs} rounded-lg`,
  sm: `${controlHeights.sm} ${controlLabels.sm} rounded-lg`,
  md: `${controlHeights.md} ${controlLabels.md} rounded-lg`,
  lg: `${controlHeights.lg} ${controlLabels.lg} rounded-lg`,
  default: `${controlHeights.default} ${controlLabels.default} rounded-lg`,
} as const;

type FabProps = Omit<ButtonPrimitive.Props, "color"> &
  VariantProps<typeof fabVariants> & {
    /** the icon while the fab is on; giving it (or `selectedLabel`) makes the fab a
     *  toggle that flips on tap, like a play / pause button */
    selectedIcon?: React.ReactNode;
    /** the label while on (extended fab) */
    selectedLabel?: React.ReactNode;
    /** controlled on state */
    selected?: boolean;
    defaultSelected?: boolean;
    onSelectedChange?: (selected: boolean) => void;
  };

/* a fab with an on-look flips between its two faces on tap: uncontrolled via
 * `defaultSelected`, or driven from outside through `selected`/`onSelectedChange` */
function useFabSelected({
  selected,
  defaultSelected,
  onSelectedChange,
  toggles,
}: {
  selected?: boolean;
  defaultSelected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  toggles: boolean;
}) {
  const [inner, setInner] = React.useState(!!defaultSelected);
  const on = selected ?? inner;
  const flip = () => {
    if (!toggles) return;
    if (selected === undefined) setInner(!on);
    onSelectedChange?.(!on);
  };
  return { on: toggles && on, flip };
}

function Fab({
  className,
  color,
  size,
  lowered,
  children,
  selectedIcon,
  selected,
  defaultSelected,
  onSelectedChange,
  onClick,
  ...props
}: FabProps) {
  const { on, flip } = useFabSelected({
    selected,
    defaultSelected,
    onSelectedChange,
    toggles: selectedIcon !== undefined,
  });
  return (
    <ButtonPrimitive
      data-slot="fab"
      aria-pressed={selectedIcon !== undefined ? on : undefined}
      data-selected={on || undefined}
      className={cn(fabVariants({ color, size, lowered }), className)}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) flip();
      }}
      {...props}
    >
      <Ripple />
      {on && selectedIcon ? selectedIcon : children}
    </ButtonPrimitive>
  );
}

type ExtendedFabProps = FabProps & {
  /** the icon; the label is `children` */
  icon?: React.ReactNode;
  /** collapse to a plain FAB (e.g. while scrolling), keeping the icon */
  collapsed?: boolean;
};

function ExtendedFab({
  className,
  color,
  size = "default",
  lowered,
  icon,
  collapsed,
  children,
  selectedIcon,
  selectedLabel,
  selected,
  defaultSelected,
  onSelectedChange,
  onClick,
  ...props
}: ExtendedFabProps) {
  const { on, flip } = useFabSelected({
    selected,
    defaultSelected,
    onSelectedChange,
    toggles: selectedIcon !== undefined || selectedLabel !== undefined,
  });
  const sizeClasses = extendedFabSizes[size ?? "default"];
  return (
    <ButtonPrimitive
      data-slot="extended-fab"
      data-collapsed={collapsed || undefined}
      aria-pressed={selectedIcon !== undefined || selectedLabel !== undefined ? on : undefined}
      data-selected={on || undefined}
      className={cn(
        fabVariants({ color, lowered, size: null }),
        sizeClasses,
        "data-collapsed:aspect-square data-collapsed:gap-0 data-collapsed:px-0",
        className,
      )}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) flip();
      }}
      {...props}
    >
      <Ripple />
      {on && selectedIcon ? selectedIcon : icon}
      <span
        className={cn(
          "grid transition-[grid-template-columns,opacity] motion-spatial-default",
          collapsed ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr]",
        )}
      >
        <span className="overflow-hidden">
          {on && selectedLabel !== undefined ? selectedLabel : children}
        </span>
      </span>
    </ButtonPrimitive>
  );
}

export { ExtendedFab, Fab, fabVariants };
