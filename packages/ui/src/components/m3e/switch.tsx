"use client";

import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";

import { cn } from "../../lib/m3e/cn";
import { controlHeights, type ControlSize } from "../../lib/m3e/control-sizes";

import { Ripple } from "./ripple";
import { CheckIcon, CloseIcon } from "./symbols";

/*
 * M3 switch: 52×32 track. The handle grows 16 → 24dp when selected and to
 * 28dp while pressed, moving on the spatial spring.
 * xs/sm use a compact 40×24 track. The native root uses the shared target height;
 * md/default/lg retain the 52×32 track inside that target.
 */

function Switch({
  className,
  size = "default",
  icons = false,
  checkedIcon,
  uncheckedIcon,
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: ControlSize;
  icons?: boolean;
  checkedIcon?: React.ReactNode;
  uncheckedIcon?: React.ReactNode;
}) {
  const compact = size === "xs" || size === "sm";
  const showChecked = icons || checkedIcon != null;
  const showUnchecked = icons || uncheckedIcon != null;

  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      data-geometry={compact ? "compact" : "standard"}
      className={cn(
        "peer group/switch relative inline-flex min-w-(--control-height) shrink-0 cursor-pointer items-center rounded-full focus-ring transition-shape outline-none",
        controlHeights[size],
        compact ? "w-10" : "w-13",
        "data-disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="switch-track"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-full border-2 border-control-outline bg-surface-container-highest transition-shape group-aria-invalid/switch:border-control-outline-error group-data-checked/switch:border-primary group-data-checked/switch:bg-primary group-data-disabled/switch:border-control-outline-disabled group-data-disabled/switch:bg-control-outline-disabled",
          compact ? "h-6 w-10" : "h-8 w-13",
        )}
      />
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "state-layer-circle pointer-events-none absolute top-1/2 left-[calc(50%-24px)] flex -translate-y-1/2 items-center justify-center rounded-full bg-outline transition-shape [transition-property:width,height,translate,background-color] state-layer-on-surface",
          compact && "left-[calc(50%-18px)]",
          // unchecked 16dp (centered 16dp from the outer left edge), checked 24dp, pressed 28dp
          "group-data-[geometry=standard]/switch:size-4 group-data-[geometry=standard]/switch:translate-x-1.5",
          "group-data-[geometry=standard]/switch:data-checked:size-6 group-data-[geometry=standard]/switch:data-checked:translate-x-5.5",
          "group-data-[geometry=standard]/switch:group-data-press/switch:size-7 group-data-[geometry=standard]/switch:group-data-press/switch:translate-x-0 group-data-[geometry=standard]/switch:group-data-press/switch:data-checked:translate-x-5",
          // Unchecked with icon: IconHandleHeight/Width 24dp (Compose SwitchTokens)
          "group-data-[geometry=standard]/switch:data-unchecked:has-data-[slot=switch-unchecked-icon]:not-group-data-press/switch:size-6 group-data-[geometry=standard]/switch:data-unchecked:has-data-[slot=switch-unchecked-icon]:not-group-data-press/switch:translate-x-0.5",
          "group-data-[geometry=compact]/switch:size-3 group-data-[geometry=compact]/switch:translate-x-1 group-data-[geometry=compact]/switch:group-data-press/switch:size-5 group-data-[geometry=compact]/switch:group-data-press/switch:translate-x-0 group-data-[geometry=compact]/switch:data-checked:size-4 group-data-[geometry=compact]/switch:data-checked:translate-x-4.5 group-data-[geometry=compact]/switch:group-data-press/switch:data-checked:translate-x-4",
          "group-data-[geometry=compact]/switch:data-unchecked:has-data-[slot=switch-unchecked-icon]:not-group-data-press/switch:size-4 group-data-[geometry=compact]/switch:data-unchecked:has-data-[slot=switch-unchecked-icon]:not-group-data-press/switch:translate-x-0.5",
          "group-hover/switch:bg-on-surface-variant data-checked:bg-on-primary data-checked:state-layer-primary group-hover/switch:data-checked:bg-primary-container",
          "group-hover/switch:before:opacity-control-hover group-focus-visible/switch:before:opacity-(--md-sys-state-focus-opacity) group-data-press/switch:before:opacity-control-pressed",
          "group-data-disabled/switch:bg-control-text-disabled group-data-disabled/switch:before:opacity-0! group-data-disabled/switch:data-checked:bg-surface",
          "group-data-[geometry=compact]/switch:[--state-layer-size:32px]",
        )}
      >
        {showChecked ? (
          <span
            data-slot="switch-checked-icon"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-on-primary-container opacity-0 transition-opacity motion-effects-default group-data-checked/switch:opacity-100 group-data-disabled/switch:group-data-checked/switch:text-on-surface group-data-disabled/switch:group-data-checked/switch:opacity-control-disabled [&_svg]:size-4 group-data-[geometry=compact]/switch:[&_svg]:size-3"
          >
            {checkedIcon ?? <CheckIcon />}
          </span>
        ) : null}
        {showUnchecked ? (
          <span
            data-slot="switch-unchecked-icon"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-surface-container-highest opacity-0 transition-opacity motion-effects-default group-data-unchecked/switch:opacity-100 group-data-disabled/switch:group-data-unchecked/switch:text-surface [&_svg]:size-4 group-data-[geometry=compact]/switch:[&_svg]:size-3"
          >
            {uncheckedIcon ?? <CloseIcon />}
          </span>
        ) : null}
        <Ripple className="inset-auto top-1/2 left-1/2 size-10 -translate-1/2 rounded-full ripple-on-surface group-data-[geometry=compact]/switch:size-8 group-data-checked/switch:ripple-primary" />
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
