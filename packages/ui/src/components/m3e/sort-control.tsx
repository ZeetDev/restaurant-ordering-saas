"use client";

import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import type { ComponentProps } from "react";

type SortControlProps<Value extends string> = Pick<
  ComponentProps<typeof SingleSelectFilter<Value>>,
  "options" | "onValueChange" | "disabled"
> & { value: Value; label?: string };

export function SortControl<Value extends string>({
  label = "Sort by",
  ...props
}: SortControlProps<Value>) {
  return (
    <SingleSelectFilter label={label} icon="sort" placeholder="Choose sort order" {...props} />
  );
}
