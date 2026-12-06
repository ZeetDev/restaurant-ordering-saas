"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/m3e/cn";

import { Ripple } from "./ripple";

function Tabs({ className, orientation = "horizontal", ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn("group/tabs flex gap-4 data-horizontal:flex-col", className)}
      {...props}
    />
  );
}

/*
 * M3 tabs.
 *  default / primary: 3dp indicator under the label, active label in primary
 *  secondary / line:  2dp full-width indicator, active label in on-surface
 *  segmented:         M3E pill that slides between segments
 * The indicator is Base UI's Tabs.Indicator, moved by the spatial spring.
 * The state layer, ripple and focus ring are clipped to a 16dp (rounded-lg) shape
 * (m3e-tab: focus-ring shape = corner.large) and inset 4dp from the divider,
 * so hover never paints a full-bleed rectangle. Hover color follows the label:
 * on-surface when unselected, primary when selected (m3e-tab hover colors).
 */
const tabsListVariants = cva(
  "group/tabs-list relative inline-flex items-center text-on-surface-variant group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col group-data-vertical/tabs:items-stretch",
  {
    variants: {
      variant: {
        default:
          "w-full border-outline-variant group-data-horizontal/tabs:h-[calc(var(--tab-height)+0.5rem)] group-data-horizontal/tabs:border-b group-data-vertical/tabs:border-r",
        primary:
          "w-full border-outline-variant group-data-horizontal/tabs:h-[calc(var(--tab-height)+0.5rem)] group-data-horizontal/tabs:border-b group-data-vertical/tabs:border-r",
        secondary:
          "w-full border-outline-variant group-data-horizontal/tabs:h-[calc(var(--tab-height)+0.5rem)] group-data-horizontal/tabs:border-b group-data-vertical/tabs:border-r",
        line: "w-full border-outline-variant group-data-horizontal/tabs:h-[calc(var(--tab-height)+0.5rem)] group-data-horizontal/tabs:border-b group-data-vertical/tabs:border-r",
        segmented:
          "w-fit gap-0.5 rounded-full bg-surface-container p-1 group-data-horizontal/tabs:h-[calc(var(--tab-height)+0.5rem)] group-data-vertical/tabs:rounded-3xl",
      },
      size: {
        xs: "[--tab-height:var(--spacing-control-xs)]",
        sm: "[--tab-height:var(--spacing-control-sm)]",
        md: "[--tab-height:var(--spacing-control-md)]",
        lg: "[--tab-height:var(--spacing-control-lg)]",
        default: "[--tab-height:var(--spacing-control-md)]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function TabsList({
  className,
  variant = "default",
  size = "default",
  children,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant, size }), className)}
      {...props}
    >
      {children}
      <TabsIndicator />
    </TabsPrimitive.List>
  );
}

function TabsIndicator({ className, ...props }: TabsPrimitive.Indicator.Props) {
  return (
    <TabsPrimitive.Indicator
      data-slot="tabs-indicator"
      className={cn(
        "pointer-events-none absolute z-0 transition-[left,width,top,height] motion-spatial-default",
        // primary: under the label, 3dp, rounded top
        "group-data-[variant=default]/tabs-list:bg-primary group-data-[variant=primary]/tabs-list:bg-primary",
        "group-data-horizontal/tabs:group-data-[variant=default]/tabs-list:bottom-0 group-data-horizontal/tabs:group-data-[variant=default]/tabs-list:left-[calc(var(--active-tab-left)+var(--spacing-control-padding-inline-standard))] group-data-horizontal/tabs:group-data-[variant=default]/tabs-list:h-0.75 group-data-horizontal/tabs:group-data-[variant=default]/tabs-list:w-[max(24px,calc(var(--active-tab-width)-2*var(--spacing-control-padding-inline-standard)))] group-data-horizontal/tabs:group-data-[variant=default]/tabs-list:rounded-t-[3px]",
        "group-data-horizontal/tabs:group-data-[variant=primary]/tabs-list:bottom-0 group-data-horizontal/tabs:group-data-[variant=primary]/tabs-list:left-[calc(var(--active-tab-left)+var(--spacing-control-padding-inline-standard))] group-data-horizontal/tabs:group-data-[variant=primary]/tabs-list:h-0.75 group-data-horizontal/tabs:group-data-[variant=primary]/tabs-list:w-[max(24px,calc(var(--active-tab-width)-2*var(--spacing-control-padding-inline-standard)))] group-data-horizontal/tabs:group-data-[variant=primary]/tabs-list:rounded-t-[3px]",
        // secondary / line: full tab width, 2dp
        "group-data-[variant=line]/tabs-list:bg-primary group-data-[variant=secondary]/tabs-list:bg-primary",
        "group-data-horizontal/tabs:group-data-[variant=line]/tabs-list:bottom-0 group-data-horizontal/tabs:group-data-[variant=line]/tabs-list:left-(--active-tab-left) group-data-horizontal/tabs:group-data-[variant=line]/tabs-list:h-0.5 group-data-horizontal/tabs:group-data-[variant=line]/tabs-list:w-(--active-tab-width)",
        "group-data-horizontal/tabs:group-data-[variant=secondary]/tabs-list:bottom-0 group-data-horizontal/tabs:group-data-[variant=secondary]/tabs-list:left-(--active-tab-left) group-data-horizontal/tabs:group-data-[variant=secondary]/tabs-list:h-0.5 group-data-horizontal/tabs:group-data-[variant=secondary]/tabs-list:w-(--active-tab-width)",
        // vertical underline variants sit on the trailing edge
        "group-data-vertical/tabs:not-group-data-[variant=segmented]/tabs-list:top-(--active-tab-top) group-data-vertical/tabs:not-group-data-[variant=segmented]/tabs-list:right-0 group-data-vertical/tabs:not-group-data-[variant=segmented]/tabs-list:h-(--active-tab-height) group-data-vertical/tabs:not-group-data-[variant=segmented]/tabs-list:w-0.75 group-data-vertical/tabs:not-group-data-[variant=segmented]/tabs-list:rounded-l-[3px]",
        // segmented: a pill behind the active segment
        "group-data-[variant=segmented]/tabs-list:top-(--active-tab-top) group-data-[variant=segmented]/tabs-list:left-(--active-tab-left) group-data-[variant=segmented]/tabs-list:h-(--active-tab-height) group-data-[variant=segmented]/tabs-list:w-(--active-tab-width) group-data-[variant=segmented]/tabs-list:rounded-full group-data-[variant=segmented]/tabs-list:bg-secondary-container",
        className,
      )}
      {...props}
    />
  );
}

function TabsTrigger({ className, children, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "state-layer relative z-1 inline-flex flex-1 cursor-pointer items-center justify-center gap-control-icon-gap overflow-hidden rounded-lg px-control-padding-inline-standard text-title-small whitespace-nowrap text-on-surface-variant focus-ring-inset transition-shape select-none state-layer-on-surface disabled:pointer-events-none disabled:opacity-38 has-data-[icon=inline-end]:pr-control-padding-inline-compact has-data-[icon=inline-start]:pl-control-padding-inline-compact data-active:state-layer-primary [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-control-icon-compact",
        "group-data-horizontal/tabs:my-1 group-data-horizontal/tabs:h-(--tab-height)",
        "group-data-vertical/tabs:my-0.5 group-data-vertical/tabs:mr-1 group-data-vertical/tabs:min-h-(--tab-height) group-data-vertical/tabs:w-auto group-data-vertical/tabs:justify-start",
        "group-data-[variant=default]/tabs-list:data-active:text-primary group-data-[variant=primary]/tabs-list:data-active:text-primary",
        "group-data-[variant=line]/tabs-list:data-active:text-on-surface group-data-[variant=secondary]/tabs-list:data-active:text-on-surface",
        "group-data-horizontal/tabs:group-data-[variant=segmented]/tabs-list:my-0 group-data-horizontal/tabs:group-data-[variant=segmented]/tabs-list:h-(--tab-height)",
        "group-data-[variant=segmented]/tabs-list:rounded-control-round group-data-[variant=segmented]/tabs-list:px-control-padding-inline-wide group-data-[variant=segmented]/tabs-list:text-control-label group-data-[variant=segmented]/tabs-list:data-active:text-on-secondary-container",
        className,
      )}
      {...props}
    >
      <Ripple />
      {children}
    </TabsPrimitive.Tab>
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("flex-1 text-body-medium outline-none", className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsIndicator, TabsList, tabsListVariants, TabsTrigger };
