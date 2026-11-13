"use client";

import { useState } from "react";

import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@workspace/ui/components/button";
import { Input, type InputProps } from "@workspace/ui/components/input";
import { cn } from "cn";

export function PasswordInput({
  className,
  visibilityLabel = "password",
  ...props
}: Omit<InputProps, "type"> & { visibilityLabel?: string }) {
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
        <HugeiconsIcon
          icon={visible ? ViewOffSlashIcon : ViewIcon}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </Button>
    </div>
  );
}
