"use client";

import { type ComponentProps, createContext, useContext } from "react";

import { cn } from "../lib/m3e/cn";

import {
  Tabs,
  TabsContent,
  TabsList as M3TabsList,
  tabsListVariants,
  TabsTrigger as M3TabsTrigger,
} from "./m3e/tabs";

type Size = "xs" | "sm" | "md" | "lg" | "xl";
const TabsSizeContext = createContext<Size>("md");
const height = {
  xs: "min-h-(--height-sm)",
  sm: "min-h-(--height-sm)",
  md: "min-h-(--height-md)",
  lg: "min-h-(--height-lg)",
  xl: "min-h-(--height-xl)",
};
function TabsList({
  variant = "default",
  size = "md",
  className,
  ...props
}: Omit<ComponentProps<typeof M3TabsList>, "variant"> & {
  variant?: "default" | "tonal" | "line" | "primary" | "secondary" | "segmented";
  size?: Size;
}) {
  return (
    <TabsSizeContext value={size}>
      <M3TabsList
        {...props}
        variant={variant === "default" || variant === "tonal" ? "segmented" : variant}
        className={cn("h-auto! max-w-full overflow-x-auto", height[size], className)}
      />
    </TabsSizeContext>
  );
}
function TabsTrigger({
  size,
  className,
  ...props
}: ComponentProps<typeof M3TabsTrigger> & { size?: Size }) {
  const inheritedSize = useContext(TabsSizeContext);
  return (
    <M3TabsTrigger
      {...props}
      className={cn("shrink-0", height[size ?? inheritedSize], className)}
    />
  );
}
export { Tabs, TabsContent, TabsList, tabsListVariants, TabsTrigger };
