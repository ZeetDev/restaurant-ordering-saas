"use client";

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

function Tabs({ className, orientation = "horizontal", ...props }: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "group/tabs flex min-w-0 gap-6 data-[orientation=horizontal]:flex-col data-[orientation=vertical]:flex-row",
        className,
      )}
      {...props}
    />
  );
}

const tabSizes = {
  xs: "[--control-height:var(--height-xs)] [--control-padding:1rem] [--control-gap:0.375rem] [--control-font-size:var(--font-size-xs)] [--control-font-weight:var(--font-weight-xs)] [--control-active-font-weight:var(--font-weight-md)]",
  sm: "[--control-height:var(--height-sm)] [--control-padding:1rem] [--control-gap:0.375rem] [--control-font-size:var(--font-size-sm)] [--control-font-weight:var(--font-weight-sm)] [--control-active-font-weight:var(--font-weight-md)]",
  md: "[--control-height:var(--height-md)] [--control-padding:1.25rem] [--control-gap:0.5rem] [--control-font-size:var(--font-size-md)] [--control-font-weight:var(--font-weight-md)] [--control-active-font-weight:var(--font-weight-md)]",
  lg: "[--control-height:var(--height-lg)] [--control-padding:1.25rem] [--control-gap:0.5rem] [--control-font-size:var(--font-size-lg)] [--control-font-weight:var(--font-weight-lg)] [--control-active-font-weight:var(--font-weight-xl)]",
  xl: "[--control-height:var(--height-xl)] [--control-padding:1.5rem] [--control-gap:0.625rem] [--control-font-size:var(--font-size-xl)] [--control-font-weight:var(--font-weight-xl)] [--control-active-font-weight:var(--font-weight-xl)]",
} as const;

const tabsListVariants = cva(
  "t-tabs group/tabs-list inline-flex max-w-full min-w-0 shrink-0 items-center gap-1 overflow-x-auto p-1 text-muted-foreground group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:items-stretch",
  {
    variants: {
      size: tabSizes,
      variant: {
        default: "w-fit rounded-full bg-muted group-data-[orientation=vertical]/tabs:rounded-card",
        tonal:
          "w-fit rounded-full bg-transparent group-data-[orientation=vertical]/tabs:rounded-card",
        line: "w-fit rounded-none border-b border-border bg-transparent p-0 group-data-[orientation=vertical]/tabs:border-r group-data-[orientation=vertical]/tabs:border-b-0",
      },
    },
    defaultVariants: {
      size: "md",
      variant: "default",
    },
  },
);

function TabsList({
  children,
  className,
  variant = "default",
  size = "md",
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      data-size={size}
      className={cn(tabsListVariants({ variant, size }), className)}
      {...props}
    >
      {children}
      <TabsPrimitive.Indicator
        aria-hidden="true"
        data-slot="tabs-indicator"
        className="t-tabs-pill"
        renderBeforeHydration
      />
    </TabsPrimitive.List>
  );
}

const tabsTriggerVariants = cva(
  [
    "t-tab relative inline-flex min-h-(--control-height) min-w-(--control-height) shrink-0 items-center justify-center gap-(--control-gap) rounded-full border border-transparent px-(--control-padding) py-2 whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow,transform] duration-200 ease-out outline-none group-data-[orientation=vertical]/tabs:justify-start hover:not-data-active:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:translate-y-px disabled:pointer-events-none disabled:text-muted-foreground disabled:opacity-70 aria-disabled:pointer-events-none aria-disabled:opacity-70 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    "data-active:bg-transparent data-active:text-primary-foreground",
    "group-data-[variant=line]/tabs-list:data-active:bg-transparent group-data-[variant=line]/tabs-list:data-active:text-foreground",
  ],
  { variants: { size: tabSizes } },
);

function TabsTrigger({
  className,
  size,
  ...props
}: TabsPrimitive.Tab.Props & VariantProps<typeof tabsTriggerVariants>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      data-size={size ?? undefined}
      className={cn(tabsTriggerVariants({ size }), className)}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        "min-w-0 flex-1 rounded-card text-body outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, tabsListVariants, TabsTrigger, tabsTriggerVariants };
