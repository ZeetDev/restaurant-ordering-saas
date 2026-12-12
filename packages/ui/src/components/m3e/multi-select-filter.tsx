"use client";

import { useId } from "react";

import { hapticFeedback } from "@workspace/ui/behavior/haptics";
import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Icon } from "@workspace/ui/components/m3e/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/m3e/select";

type MultiSelectFilterProps<Value extends string> = {
  label: string;
  placeholder: string;
  icon: string;
  options: readonly { value: Value; label: string; disabled?: boolean }[];
  value: readonly Value[];
  onValueChange: (value: Value[]) => void;
  disabled?: boolean;
};

export function MultiSelectFilter<Value extends string>({
  label,
  placeholder,
  icon,
  options,
  value,
  onValueChange,
  disabled,
}: MultiSelectFilterProps<Value>) {
  const valueId = useId();

  return (
    <div className="min-w-0 w-full">
      <Select<Value, true>
        multiple
        items={options}
        value={[...value]}
        disabled={disabled}
        onValueChange={(next) => {
          hapticFeedback("selection");
          onValueChange(next);
        }}
      >
        <SelectTrigger
          className="w-full"
          label={label}
          aria-label={label}
          aria-describedby={valueId}
          leadingIcon={<Icon name={icon} />}
        >
          <SelectValue id={valueId} placeholder={placeholder}>
            {value.length > 1 ? (
              <>
                <span className="sr-only">{value.length} selected</span>
                <span aria-hidden="true">
                  <SlidingNumber value={value.length} /> selected
                </span>
              </>
            ) : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
