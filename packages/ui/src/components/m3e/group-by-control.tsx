"use client";

import { SingleSelectFilter } from "@workspace/ui/components/m3e/single-select-filter";
import type { ComponentProps } from "react";

type GroupByControlProps<Value extends string> = Pick<
  ComponentProps<typeof SingleSelectFilter<Value>>,
  "options" | "onValueChange" | "disabled"
> & { value: Value };

export function GroupByControl<Value extends string>(props: GroupByControlProps<Value>) {
  return (
    <SingleSelectFilter label="Group by" icon="category" placeholder="Choose grouping" {...props} />
  );
}
