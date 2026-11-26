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
import { useTheme } from "next-themes";

/** A submission acknowledges the tap, never the account outcome. */
export function AuthInteractions({ children }: { children: ReactNode }) {
  const { feedback } = useHaptics();
  return (
    <div className="space-y-5" onSubmitCapture={() => feedback("tap")}>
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
        onClick={() => haptics.setEnabled(!haptics.enabled)}
      >
        Haptics {haptics.enabled ? "on" : "off"}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" />}>Appearance</DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end">
          <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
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
