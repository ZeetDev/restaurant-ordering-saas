"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@workspace/ui/components/button";
import type { ComponentProps, ReactNode } from "react";

function NavigationDrawer({
  children,
  open,
  onOpenChange,
}: {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {children}
    </Dialog.Root>
  );
}

function NavigationDrawerTrigger({
  children,
  label = "Open floor navigation",
}: {
  children: ReactNode;
  label?: string;
}) {
  return (
    <Dialog.Trigger
      render={<Button variant="outline" size="icon-sm" className="lg:hidden" />}
      aria-label={label}
    >
      {children}
    </Dialog.Trigger>
  );
}

function NavigationDrawerPanel({
  children,
  closeIcon,
  title = "Floor navigation",
  closeLabel = "Close floor navigation",
  finalFocus,
}: {
  children: ReactNode;
  closeIcon: ReactNode;
  title?: string;
  closeLabel?: string;
  finalFocus?: ComponentProps<typeof Dialog.Popup>["finalFocus"];
}) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop
        data-slot="navigation-drawer-backdrop"
        className="fixed inset-0 z-40 bg-black/50"
      />
      <Dialog.Popup
        finalFocus={finalFocus}
        className={({ open, transitionStatus }) =>
          `t-modal fixed inset-y-0 left-0 z-50 flex w-[min(19rem,calc(100%-1rem))] flex-col overflow-hidden rounded-r-card bg-sidebar text-sidebar-foreground outline-none ${
            transitionStatus === "starting" ? "" : open ? "is-open" : "is-closing"
          }`
        }
      >
        <Dialog.Title className="sr-only">{title}</Dialog.Title>
        <Dialog.Close
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute top-4 right-3 z-10 text-sidebar-foreground hover:bg-sidebar-accent"
            />
          }
          aria-label={closeLabel}
        >
          {closeIcon}
        </Dialog.Close>
        <div
          data-slot="navigation-drawer-content"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          {children}
        </div>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}

export { NavigationDrawer, NavigationDrawerPanel, NavigationDrawerTrigger };
