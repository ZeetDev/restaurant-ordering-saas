"use client";

import { type ComponentProps, useState } from "react";

import { Button } from "@workspace/ui/components/button";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Input } from "@workspace/ui/components/m3e/input";
import { cn } from "@workspace/ui/lib/m3e/cn";

export function PasswordInput({
  className,
  visibilityLabel = "password",
  ...props
}: Omit<ComponentProps<typeof Input>, "type"> & { visibilityLabel?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative min-w-0">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-14", className)} />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-1 -translate-y-1/2 active:not-aria-[haspopup]:-translate-y-1/2 disabled:-translate-y-1/2"
        aria-label={`${visible ? "Hide" : "Show"} ${visibilityLabel}`}
        aria-pressed={visible}
        disabled={props.disabled}
        onClick={() => setVisible((previous) => !previous)}
      >
        <Icon name={visible ? "visibility_off" : "visibility"} aria-hidden="true" />
      </Button>
    </div>
  );
}
