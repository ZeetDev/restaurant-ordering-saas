"use client";

import * as React from "react";

import { cn } from "../../lib/m3e/cn";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-control-icon-gap text-control-value text-on-surface select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:text-control-text-disabled peer-disabled:cursor-not-allowed peer-disabled:text-control-text-disabled",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
