"use client";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { FilterChip } from "@workspace/ui/components/m3e/chip";

type QuickFilterChipsProps<Value extends string> = {
  label: string;
  options: readonly {
    value: Value;
    label: string;
    icon?: string;
    disabled?: boolean;
  }[];
  value: readonly Value[];
  onValueChange: (value: Value[]) => void;
};

export function QuickFilterChips<Value extends string>({
  label,
  options,
  value,
  onValueChange,
}: QuickFilterChipsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <FilterChip
          key={option.value}
          icon={option.icon}
          disabled={option.disabled}
          pressed={value.includes(option.value)}
          onPressedChange={(pressed) => {
            hapticFeedback("selection");
            onValueChange(
              pressed ? [...value, option.value] : value.filter((entry) => entry !== option.value),
            );
          }}
        >
          {option.label}
        </FilterChip>
      ))}
    </div>
  );
}
