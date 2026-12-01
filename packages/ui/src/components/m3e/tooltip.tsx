"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

import { cn } from "../../lib/m3e/cn";

import { Icon } from "./icon";
import { usePortalContainer } from "./portal-container";

function TooltipProvider({ delay = 500, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />;
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger({ ...props }: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<TooltipPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
  const container = usePortalContainer();
  return (
    <TooltipPrimitive.Portal container={container}>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        className="isolate z-50"
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "z-50 inline-flex min-h-6 w-fit max-w-xs motion-popup items-center gap-1.5 rounded-xs bg-inverse-surface px-2 py-1 text-body-small text-inverse-on-surface has-data-[slot=kbd]:pr-1 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:bg-inverse-on-surface/20 **:data-[slot=kbd]:text-inverse-on-surface",
            className,
          )}
          {...props}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

function IconTooltip({
  icon,
  label,
  render,
}: {
  icon: string;
  label: ReactNode;
  render: ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={render} />
      <TooltipContent>
        <Icon name={icon} aria-hidden="true" />
        <span className="min-w-0 wrap-anywhere">{label}</span>
      </TooltipContent>
    </Tooltip>
  );
}

export { IconTooltip, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
