"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { useHaptics } from "@workspace/ui/behavior/haptics";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { toast } from "@workspace/ui/components/m3e/sonner";
import { useTheme } from "next-themes";

/** Auth navigation uses a soft tap; forms own validation and result feedback. */
export function AuthInteractions({ children }: { children: ReactNode }) {
  const { feedback } = useHaptics();
  useEffect(() => () => toast.dismiss(), []);
  return (
    <div
      className="space-y-5"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
        if (link && !link.closest('[aria-disabled="true"], [data-disabled]')) feedback("tap");
      }}
    >
      {children}
    </div>
  );
}

export function AuthPreferences() {
  const haptics = useHaptics();
  const { setTheme, theme } = useTheme();
  return (
    <>
      <Button
        variant="ghost"
        aria-pressed={haptics.enabled}
        onClick={() => {
          haptics.setEnabled(!haptics.enabled);
          if (!haptics.enabled) haptics.feedback("selection");
        }}
      >
        Haptics {haptics.enabled ? "on" : "off"}
      </Button>
      <DropdownMenu
        onOpenChange={(_, details) => {
          if (details.reason === "trigger-press") haptics.feedback("selection");
        }}
      >
        <DropdownMenuTrigger render={<Button variant="ghost" />}>Appearance</DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end">
          <DropdownMenuRadioGroup
            value={theme ?? "system"}
            onValueChange={(value) => {
              if (value === (theme ?? "system")) return;
              haptics.feedback("selection");
              setTheme(value);
            }}
          >
            <DropdownMenuRadioItem value="system">Use device setting</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

/** Announce an explicit result after a form is replaced. */
export function AuthResult({ children }: { children: ReactNode }) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const heading = target.current?.querySelector("h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    } else target.current?.focus();
  }, []);
  return (
    <div ref={target} tabIndex={-1} className="space-y-5 outline-none">
      {children}
    </div>
  );
}
