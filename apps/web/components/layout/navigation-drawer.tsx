"use client";

import { type ComponentProps, type ReactNode } from "react";

import { Button } from "@workspace/ui/components/m3e/button";
import { ScrollArea } from "@workspace/ui/components/m3e/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/m3e/sheet";

export function NavigationDrawer({
  children,
  open,
  onOpenChange,
}: {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {children}
    </Sheet>
  );
}
export function NavigationDrawerTrigger({
  children,
  label = "Open navigation",
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <span className="lg:hidden">
      <SheetTrigger render={<Button variant="outline" size="icon"></Button>} aria-label={label}>
        {children}
      </SheetTrigger>
    </span>
  );
}
export function NavigationDrawerPanel({
  children,
  title = "Navigation",
  finalFocus,
}: {
  children: ReactNode;
  title?: string;
  closeIcon?: ReactNode;
  closeLabel?: string;
  finalFocus?: ComponentProps<typeof SheetContent>["finalFocus"];
}) {
  return (
    <SheetContent side="left" finalFocus={finalFocus}>
      <SheetHeader>
        <SheetTitle>{title}</SheetTitle>
      </SheetHeader>
      <ScrollArea>{children}</ScrollArea>
    </SheetContent>
  );
}
